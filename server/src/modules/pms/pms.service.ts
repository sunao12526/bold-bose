import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class PmsService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Project & Member =================

  async findProjects(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'pmsProject', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneProject(id: number) {
    const project = await this.prisma.pmsProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('项目不存在');
    return project;
  }

  async createProject(userId: number, data: any) {
    const dup = await this.prisma.pmsProject.findUnique({
      where: { code: data.code },
    });
    if (dup) throw new BadRequestException(`项目编码 [${data.code}] 已存在`);

    return this.prisma.$transaction(async (tx) => {
      const project = await tx.pmsProject.create({
        data: {
          code: data.code,
          name: data.name,
          description: data.description ?? null,
          ownerUserId: userId,
          startDate: data.startDate ? new Date(data.startDate) : null,
          endDate: data.endDate ? new Date(data.endDate) : null,
          status: 10,
          progress: 0,
        },
      });

      await tx.pmsProjectMember.create({
        data: { projectId: project.id, userId, role: 3 },
      });

      return project;
    });
  }

  async updateProject(id: number, data: any) {
    await this.findOneProject(id);
    const updateData: any = { ...data };
    if (data.startDate !== undefined) {
      updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    }
    if (data.endDate !== undefined) {
      updateData.endDate = data.endDate ? new Date(data.endDate) : null;
    }
    return this.prisma.pmsProject.update({ where: { id }, data: updateData });
  }

  async addProjectMember(projectId: number, userId: number, role = 1) {
    await this.findOneProject(projectId);
    return this.prisma.pmsProjectMember.upsert({
      where: { projectId_userId: { projectId, userId } },
      update: { role },
      create: { projectId, userId, role },
    });
  }

  async findProjectMembers(projectId: number) {
    return this.prisma.pmsProjectMember.findMany({
      where: { projectId },
      orderBy: [{ role: 'desc' }, { id: 'asc' }],
    });
  }

  // ================= Iteration & WorkItem & WorkLog =================

  async findIterations(projectId: number) {
    return this.prisma.pmsIteration.findMany({
      where: { projectId },
      orderBy: { id: 'desc' },
    });
  }

  async createIteration(data: any) {
    await this.findOneProject(data.projectId);
    return this.prisma.pmsIteration.create({
      data: {
        projectId: data.projectId,
        name: data.name,
        goal: data.goal ?? null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        status: 0,
      },
    });
  }

  async updateIterationStatus(id: number, status: number) {
    const it = await this.prisma.pmsIteration.findUnique({ where: { id } });
    if (!it) throw new NotFoundException('迭代不存在');
    return this.prisma.pmsIteration.update({ where: { id }, data: { status } });
  }

  async findWorkItems(query: any) {
    const where: any = {};
    if (query?.projectId) where.projectId = Number(query.projectId);
    if (query?.iterationId) where.iterationId = Number(query.iterationId);
    if (query?.type) where.type = Number(query.type);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }
    if (query?.title) where.title = { contains: query.title };

    return paginateQuery(this.prisma, 'pmsWorkItem', query || {}, {
      where,
      orderBy: [{ priority: 'desc' }, { id: 'desc' }],
    });
  }

  async createWorkItem(userId: number, data: any) {
    await this.findOneProject(data.projectId);
    return this.prisma.pmsWorkItem.create({
      data: {
        projectId: data.projectId,
        iterationId: data.iterationId ?? null,
        type: data.type ?? 2,
        title: data.title,
        description: data.description ?? null,
        priority: data.priority ?? 2,
        assigneeUserId: data.assigneeUserId ?? null,
        creatorId: userId,
        estimatedHours: data.estimatedHours ?? 0,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        status: 10,
      },
    });
  }

  async updateWorkItemStatus(id: number, status: number) {
    const item = await this.prisma.pmsWorkItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('工作项不存在');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.pmsWorkItem.update({
        where: { id },
        data: { status },
      });

      const totalCount = await tx.pmsWorkItem.count({
        where: { projectId: item.projectId, status: { not: 40 } },
      });
      const doneCount = await tx.pmsWorkItem.count({
        where: { projectId: item.projectId, status: 30 },
      });
      const progress =
        totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

      await tx.pmsProject.update({
        where: { id: item.projectId },
        data: { progress },
      });

      return { workItem: updated, projectProgress: progress };
    });
  }

  async logWorkHours(
    userId: number,
    workItemId: number,
    hours: number,
    content?: string,
  ) {
    const item = await this.prisma.pmsWorkItem.findUnique({
      where: { id: workItemId },
    });
    if (!item) throw new NotFoundException('工作项不存在');

    return this.prisma.$transaction(async (tx) => {
      const log = await tx.pmsWorkLog.create({
        data: {
          workItemId,
          userId,
          hours,
          content: content ?? null,
        },
      });
      const updatedItem = await tx.pmsWorkItem.update({
        where: { id: workItemId },
        data: { actualHours: { increment: hours } },
      });
      return { log, workItem: updatedItem };
    });
  }

  // ================= Knowledge Library & Document + Recycle =================

  async findLibraries() {
    return this.prisma.pmsKnowledgeLibrary.findMany({
      orderBy: { id: 'desc' },
    });
  }

  async createLibrary(userId: number, data: any) {
    return this.prisma.pmsKnowledgeLibrary.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        ownerUserId: userId,
        isPublic: data.isPublic ?? false,
      },
    });
  }

  async findDocs(query: any, includeDeleted = false) {
    const where: any = {
      deletedAt: includeDeleted ? { not: null } : null,
    };
    if (query?.libraryId) where.libraryId = Number(query.libraryId);
    if (query?.title) where.title = { contains: query.title };

    return paginateQuery(this.prisma, 'pmsKnowledgeDoc', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneDoc(id: number) {
    const doc = await this.prisma.pmsKnowledgeDoc.findUnique({ where: { id } });
    if (!doc || doc.deletedAt) throw new NotFoundException('知识文档不存在');
    return this.prisma.pmsKnowledgeDoc.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });
  }

  async createDoc(userId: number, data: any) {
    const lib = await this.prisma.pmsKnowledgeLibrary.findUnique({
      where: { id: data.libraryId },
    });
    if (!lib) throw new NotFoundException('知识库空间不存在');

    return this.prisma.pmsKnowledgeDoc.create({
      data: {
        libraryId: lib.id,
        parentId: data.parentId ?? 0,
        title: data.title,
        content: data.content,
        creatorId: userId,
      },
    });
  }

  async updateDoc(id: number, data: any) {
    const doc = await this.prisma.pmsKnowledgeDoc.findUnique({ where: { id } });
    if (!doc || doc.deletedAt) throw new NotFoundException('知识文档不存在');
    return this.prisma.pmsKnowledgeDoc.update({ where: { id }, data });
  }

  async likeDoc(id: number) {
    const doc = await this.prisma.pmsKnowledgeDoc.findUnique({ where: { id } });
    if (!doc || doc.deletedAt) throw new NotFoundException('知识文档不存在');
    return this.prisma.pmsKnowledgeDoc.update({
      where: { id },
      data: { likeCount: { increment: 1 } },
    });
  }

  async softDeleteDoc(id: number) {
    const doc = await this.prisma.pmsKnowledgeDoc.findUnique({ where: { id } });
    if (!doc || doc.deletedAt) throw new NotFoundException('知识文档不存在');
    return this.prisma.pmsKnowledgeDoc.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restoreDoc(id: number) {
    const doc = await this.prisma.pmsKnowledgeDoc.findUnique({ where: { id } });
    if (!doc || !doc.deletedAt) {
      throw new NotFoundException('回收站中不存在该文档');
    }
    return this.prisma.pmsKnowledgeDoc.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async purgeDoc(id: number) {
    const doc = await this.prisma.pmsKnowledgeDoc.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('知识文档不存在');
    return this.prisma.pmsKnowledgeDoc.delete({ where: { id } });
  }

  // ================= Workbench Summary =================

  async getProjectWorkbench(projectId?: number) {
    if (projectId) {
      const project = await this.findOneProject(projectId);
      const [todoCount, doingCount, doneCount, hoursAgg] = await Promise.all([
        this.prisma.pmsWorkItem.count({ where: { projectId, status: 10 } }),
        this.prisma.pmsWorkItem.count({ where: { projectId, status: 20 } }),
        this.prisma.pmsWorkItem.count({ where: { projectId, status: 30 } }),
        this.prisma.pmsWorkItem.aggregate({
          where: { projectId },
          _sum: { estimatedHours: true, actualHours: true },
        }),
      ]);
      return {
        project,
        todoCount,
        doingCount,
        doneCount,
        estimatedHours: hoursAgg._sum.estimatedHours ?? 0,
        actualHours: hoursAgg._sum.actualHours ?? 0,
      };
    }

    const [projectCount, workItemCount, libraryCount, docCount] =
      await Promise.all([
        this.prisma.pmsProject.count(),
        this.prisma.pmsWorkItem.count(),
        this.prisma.pmsKnowledgeLibrary.count(),
        this.prisma.pmsKnowledgeDoc.count({ where: { deletedAt: null } }),
      ]);

    return {
      projectCount,
      workItemCount,
      libraryCount,
      docCount,
    };
  }
}
