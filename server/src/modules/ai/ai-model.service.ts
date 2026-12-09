import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

export function maskApiKey(rawKey: string): string {
  if (!rawKey) return '';
  if (rawKey === 'mock') return 'mock';
  if (rawKey.length <= 8) {
    return `${rawKey.slice(0, 2)}****`;
  }
  return `${rawKey.slice(0, 4)}****${rawKey.slice(-4)}`;
}

@Injectable()
export class AiModelService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= API Key =================

  private sanitizeApiKeyRecord<T extends { apiKey: string }>(record: T): T {
    return {
      ...record,
      apiKey: maskApiKey(record.apiKey),
    };
  }

  async findAllApiKeys(query: {
    page?: number | string;
    pageSize?: number | string;
    name?: string;
    platform?: string;
    status?: CommonStatus;
  }) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.platform) where.platform = query.platform;
    if (query?.status) where.status = query.status;

    const result = await paginateQuery<any>(this.prisma, 'aiApiKey', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
    return {
      ...result,
      items: result.items.map((item) => this.sanitizeApiKeyRecord(item)),
    };
  }

  async findSimpleApiKeys() {
    const rows = await this.prisma.aiApiKey.findMany({
      where: { status: CommonStatus.ENABLE },
      select: { id: true, name: true, platform: true },
      orderBy: { id: 'desc' },
    });
    return rows;
  }

  async findOneApiKey(id: number) {
    const record = await this.prisma.aiApiKey.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('API Key 配置不存在');
    return this.sanitizeApiKeyRecord(record);
  }

  async createApiKey(data: {
    name: string;
    apiKey: string;
    platform: string;
    url?: string | null;
    status?: CommonStatus;
  }) {
    const created = await this.prisma.aiApiKey.create({
      data: {
        name: data.name,
        apiKey: data.apiKey,
        platform: data.platform,
        url: data.url ?? null,
        status: data.status ?? CommonStatus.ENABLE,
      },
    });
    return this.sanitizeApiKeyRecord(created);
  }

  async updateApiKey(
    id: number,
    data: {
      name?: string;
      apiKey?: string;
      platform?: string;
      url?: string | null;
      status?: CommonStatus;
    },
  ) {
    await this.findOneApiKey(id);
    const updated = await this.prisma.aiApiKey.update({
      where: { id },
      data,
    });
    return this.sanitizeApiKeyRecord(updated);
  }

  async removeApiKey(id: number) {
    await this.findOneApiKey(id);
    const usedCount = await this.prisma.aiModel.count({ where: { keyId: id } });
    if (usedCount > 0) {
      throw new BadRequestException('该 API Key 仍被模型引用，请先解绑或删除模型');
    }
    return this.prisma.aiApiKey.delete({ where: { id } });
  }

  // ================= Model =================

  async findAllModels(query: {
    page?: number | string;
    pageSize?: number | string;
    name?: string;
    model?: string;
    platform?: string;
    type?: number | string;
    status?: CommonStatus;
  }) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.model) where.model = { contains: query.model };
    if (query?.platform) where.platform = query.platform;
    if (query?.type !== undefined && query?.type !== '') {
      where.type = Number(query.type);
    }
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'aiModel', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async findSimpleModels(type?: number) {
    const where: any = { status: CommonStatus.ENABLE };
    if (type !== undefined) where.type = type;
    return this.prisma.aiModel.findMany({
      where,
      select: {
        id: true,
        name: true,
        model: true,
        platform: true,
        type: true,
      },
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async findOneModel(id: number) {
    const model = await this.prisma.aiModel.findUnique({ where: { id } });
    if (!model) throw new NotFoundException('AI 模型配置不存在');
    return model;
  }

  async createModel(data: {
    keyId: number;
    name: string;
    model: string;
    platform: string;
    type?: number;
    sort?: number;
    status?: CommonStatus;
    temperature?: number | null;
    maxTokens?: number | null;
    maxContexts?: number;
  }) {
    const key = await this.prisma.aiApiKey.findUnique({
      where: { id: data.keyId },
    });
    if (!key) {
      throw new BadRequestException('关联的 API Key 不存在');
    }

    return this.prisma.aiModel.create({
      data: {
        keyId: data.keyId,
        name: data.name,
        model: data.model,
        platform: data.platform,
        type: data.type ?? 1,
        sort: data.sort ?? 0,
        status: data.status ?? CommonStatus.ENABLE,
        temperature: data.temperature ?? null,
        maxTokens: data.maxTokens ?? null,
        maxContexts: data.maxContexts ?? 10,
      },
    });
  }

  async updateModel(id: number, data: any) {
    await this.findOneModel(id);
    if (data.keyId !== undefined) {
      const key = await this.prisma.aiApiKey.findUnique({
        where: { id: data.keyId },
      });
      if (!key) {
        throw new BadRequestException('关联的 API Key 不存在');
      }
    }
    return this.prisma.aiModel.update({ where: { id }, data });
  }

  async removeModel(id: number) {
    await this.findOneModel(id);
    return this.prisma.aiModel.delete({ where: { id } });
  }

  async resolveActiveModelWithKey(modelId?: number | null, type = 1) {
    const model = modelId
      ? await this.prisma.aiModel.findUnique({
          where: { id: modelId },
          include: { apiKey: true },
        })
      : await this.prisma.aiModel.findFirst({
          where: { status: CommonStatus.ENABLE, type },
          include: { apiKey: true },
          orderBy: [{ sort: 'asc' }, { id: 'asc' }],
        });

    if (!model || model.status !== CommonStatus.ENABLE) {
      throw new NotFoundException('未找到可用的 AI 模型配置');
    }
    if (!model.apiKey || model.apiKey.status !== CommonStatus.ENABLE) {
      throw new BadRequestException(`模型 [${model.name}] 关联的 API Key 未启用`);
    }
    return model;
  }

  // ================= Chat Role =================

  async findAllChatRoles(query: {
    page?: number | string;
    pageSize?: number | string;
    name?: string;
    category?: string;
    publicStatus?: boolean;
    status?: CommonStatus;
  }) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.category) where.category = query.category;
    if (query?.publicStatus !== undefined) where.publicStatus = query.publicStatus;
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'aiChatRole', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async findMyChatRoles(userId: number, query: any) {
    const where: any = {
      status: CommonStatus.ENABLE,
      OR: [{ publicStatus: true }, { userId }],
    };
    if (query?.name) where.name = { contains: query.name };
    if (query?.category) where.category = query.category;

    return paginateQuery(this.prisma, 'aiChatRole', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async findChatRoleCategories(): Promise<string[]> {
    const rows = await this.prisma.aiChatRole.findMany({
      where: { status: CommonStatus.ENABLE, category: { not: null } },
      select: { category: true },
      distinct: ['category'],
      orderBy: { sort: 'asc' },
    });
    return rows.map((r) => r.category!).filter(Boolean);
  }

  async findOneChatRole(id: number) {
    const role = await this.prisma.aiChatRole.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('聊天角色不存在');
    return role;
  }

  async createChatRole(userId: number, data: any) {
    return this.prisma.aiChatRole.create({
      data: {
        userId,
        modelId: data.modelId ?? null,
        name: data.name,
        avatar: data.avatar ?? null,
        category: data.category ?? null,
        sort: data.sort ?? 0,
        description: data.description ?? null,
        systemMessage: data.systemMessage ?? null,
        publicStatus: data.publicStatus ?? true,
        status: data.status ?? CommonStatus.ENABLE,
      },
    });
  }

  async updateChatRole(id: number, data: any) {
    await this.findOneChatRole(id);
    return this.prisma.aiChatRole.update({ where: { id }, data });
  }

  async removeChatRole(id: number) {
    await this.findOneChatRole(id);
    return this.prisma.aiChatRole.delete({ where: { id } });
  }
}
