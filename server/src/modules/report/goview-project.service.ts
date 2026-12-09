import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class GoViewProjectService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    creatorId: number,
    data: {
      name: string;
      picUrl?: string | null;
      content?: string | null;
      status?: CommonStatus;
      remark?: string | null;
    },
  ) {
    return this.prisma.reportGoViewProject.create({
      data: {
        name: data.name,
        picUrl: data.picUrl ?? null,
        content: data.content ?? null,
        status: data.status ?? CommonStatus.ENABLE,
        remark: data.remark ?? null,
        creatorId,
      },
    });
  }

  async update(
    userId: number,
    data: {
      id: number;
      name?: string;
      picUrl?: string | null;
      content?: string | null;
      status?: CommonStatus;
      remark?: string | null;
    },
  ) {
    const project = await this.findOne(data.id);
    if (project.creatorId !== userId && userId !== 1) {
      throw new ForbiddenException('无权修改他人创建的大屏项目');
    }

    const { id, ...rest } = data;
    return this.prisma.reportGoViewProject.update({
      where: { id },
      data: rest,
    });
  }

  async remove(userId: number, id: number) {
    const project = await this.findOne(id);
    if (project.creatorId !== userId && userId !== 1) {
      throw new ForbiddenException('无权删除他人创建的大屏项目');
    }
    return this.prisma.reportGoViewProject.delete({ where: { id } });
  }

  async findOne(id: number) {
    const project = await this.prisma.reportGoViewProject.findUnique({
      where: { id },
    });
    if (!project) {
      throw new NotFoundException('GoView 大屏项目不存在');
    }
    return project;
  }

  async findPage(
    query: {
      page?: number | string;
      pageSize?: number | string;
      name?: string;
      status?: CommonStatus;
    },
    creatorId?: number,
  ) {
    const where: any = {};
    if (creatorId !== undefined) {
      where.creatorId = creatorId;
    }
    if (query?.name) {
      where.name = { contains: query.name };
    }
    if (query?.status) {
      where.status = query.status;
    }

    return paginateQuery(this.prisma, 'reportGoViewProject', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }
}
