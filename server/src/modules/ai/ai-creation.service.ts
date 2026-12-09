import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';
import { AiLlmClient } from './ai-llm.client';
import { AiModelService } from './ai-model.service';

@Injectable()
export class AiCreationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly modelService: AiModelService,
    private readonly llmClient: AiLlmClient,
  ) {}

  // ================= AI Write =================

  async findWritePage(userId: number, query: any) {
    const where: any = { userId };
    if (query?.type) where.type = Number(query.type);
    if (query?.prompt) where.prompt = { contains: query.prompt };

    return paginateQuery(this.prisma, 'aiWriteRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async generateWrite(
    userId: number,
    data: {
      type?: number;
      modelId?: number | null;
      prompt: string;
      originalContent?: string | null;
      length?: number;
      format?: number;
      tone?: number;
      language?: number;
    },
  ) {
    const model = await this.modelService.resolveActiveModelWithKey(
      data.modelId,
      1,
    );

    const systemHint =
      data.type === 2
        ? '你是一个专业智能写作助手，请根据原文与回复要求生成得体清晰的回复内容。'
        : '你是一个专业智能写作助手，请根据用户提示词直接输出高质量文案内容。';

    const userPromptParts = [`写作要求：${data.prompt}`];
    if (data.originalContent) {
      userPromptParts.push(`原文内容：\n${data.originalContent}`);
    }

    let generatedContent: string | null = null;
    let errorMessage: string | null = null;

    try {
      generatedContent = await this.llmClient.chatCompletion({
        platform: model.apiKey.platform,
        apiKey: model.apiKey.apiKey,
        baseUrl: model.apiKey.url,
        model: model.model,
        messages: [
          { role: 'system', content: systemHint },
          { role: 'user', content: userPromptParts.join('\n\n') },
        ],
        temperature: model.temperature,
        maxTokens: model.maxTokens,
      });
    } catch (err: any) {
      errorMessage = err?.message || String(err);
      await this.prisma.aiWriteRecord.create({
        data: {
          userId,
          type: data.type ?? 1,
          platform: model.apiKey.platform,
          modelId: model.id,
          model: model.model,
          prompt: data.prompt,
          originalContent: data.originalContent ?? null,
          length: data.length ?? null,
          format: data.format ?? null,
          tone: data.tone ?? null,
          language: data.language ?? null,
          errorMessage,
        },
      });
      throw err;
    }

    return this.prisma.aiWriteRecord.create({
      data: {
        userId,
        type: data.type ?? 1,
        platform: model.apiKey.platform,
        modelId: model.id,
        model: model.model,
        prompt: data.prompt,
        generatedContent,
        originalContent: data.originalContent ?? null,
        length: data.length ?? null,
        format: data.format ?? null,
        tone: data.tone ?? null,
        language: data.language ?? null,
      },
    });
  }

  async deleteWrite(userId: number, id: number) {
    const record = await this.prisma.aiWriteRecord.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('写作记录不存在');
    if (record.userId !== userId && userId !== 1) {
      throw new ForbiddenException('无权删除他人写作记录');
    }
    return this.prisma.aiWriteRecord.delete({ where: { id } });
  }

  // ================= AI Image =================

  async findMyImages(userId: number, query: any) {
    const where: any = { userId };
    if (query?.prompt) where.prompt = { contains: query.prompt };
    if (query?.status !== undefined) where.status = Number(query.status);

    return paginateQuery(this.prisma, 'aiImageRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findPublicImages(query: any) {
    const where: any = { publicStatus: true, status: 20 };
    if (query?.prompt) where.prompt = { contains: query.prompt };

    return paginateQuery(this.prisma, 'aiImageRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async drawImage(
    userId: number,
    data: {
      modelId?: number | null;
      prompt: string;
      width?: number;
      height?: number;
      options?: Record<string, any>;
    },
  ) {
    const model = await this.modelService.resolveActiveModelWithKey(
      data.modelId,
      2,
    );

    const record = await this.prisma.aiImageRecord.create({
      data: {
        userId,
        platform: model.apiKey.platform,
        modelId: model.id,
        model: model.model,
        prompt: data.prompt,
        width: data.width ?? 1024,
        height: data.height ?? 1024,
        status: 10,
        options: data.options ?? undefined,
      },
    });

    try {
      const picUrl = await this.llmClient.generateImage({
        platform: model.apiKey.platform,
        apiKey: model.apiKey.apiKey,
        baseUrl: model.apiKey.url,
        model: model.model,
        prompt: data.prompt,
        width: data.width ?? 1024,
        height: data.height ?? 1024,
      });

      return this.prisma.aiImageRecord.update({
        where: { id: record.id },
        data: {
          status: 20,
          picUrl,
          finishTime: new Date(),
        },
      });
    } catch (err: any) {
      await this.prisma.aiImageRecord.update({
        where: { id: record.id },
        data: {
          status: 30,
          errorMessage: err?.message || String(err),
          finishTime: new Date(),
        },
      });
      throw err;
    }
  }

  async toggleImagePublic(userId: number, id: number) {
    const record = await this.prisma.aiImageRecord.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('绘图记录不存在');
    if (record.userId !== userId && userId !== 1) {
      throw new ForbiddenException('无权操作他人绘图作品');
    }
    return this.prisma.aiImageRecord.update({
      where: { id },
      data: { publicStatus: !record.publicStatus },
    });
  }

  async deleteImage(userId: number, id: number) {
    const record = await this.prisma.aiImageRecord.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('绘图记录不存在');
    if (record.userId !== userId && userId !== 1) {
      throw new ForbiddenException('无权删除他人绘图作品');
    }
    return this.prisma.aiImageRecord.delete({ where: { id } });
  }
}
