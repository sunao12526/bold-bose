import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class ReportFileService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    page?: number | string;
    pageSize?: number | string;
    name?: string;
    status?: CommonStatus;
  }) {
    const where: any = {};
    if (query?.name) {
      where.name = { contains: query.name };
    }
    if (query?.status) {
      where.status = query.status;
    }

    return paginateQuery(this.prisma, 'reportFile', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const file = await this.prisma.reportFile.findUnique({ where: { id } });
    if (!file) {
      throw new NotFoundException('报表文件不存在');
    }
    return file;
  }

  async create(
    creatorId: number,
    data: {
      name: string;
      content: string;
      remark?: string | null;
      status?: CommonStatus;
    },
  ) {
    const existing = await this.prisma.reportFile.findUnique({
      where: { name: data.name },
    });
    if (existing) {
      throw new BadRequestException(`报表文件 [${data.name}] 已存在`);
    }

    return this.prisma.reportFile.create({
      data: {
        name: data.name,
        content: data.content,
        remark: data.remark ?? null,
        status: data.status ?? CommonStatus.ENABLE,
        creatorId,
      },
    });
  }

  async update(
    id: number,
    data: {
      name?: string;
      content?: string;
      remark?: string | null;
      status?: CommonStatus;
    },
  ) {
    await this.findOne(id);
    if (data.name) {
      const dup = await this.prisma.reportFile.findFirst({
        where: { name: data.name, id: { not: id } },
      });
      if (dup) {
        throw new BadRequestException(`报表文件 [${data.name}] 已存在`);
      }
    }

    return this.prisma.reportFile.update({
      where: { id },
      data,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.reportFile.delete({ where: { id } });
  }
}
