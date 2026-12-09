import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { AiLlmClient, LlmChatMessage } from './ai-llm.client';
import { AiModelService } from './ai-model.service';
import { AiKnowledgeService } from './ai-knowledge.service';

@Injectable()
export class AiChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly modelService: AiModelService,
    private readonly knowledgeService: AiKnowledgeService,
    private readonly llmClient: AiLlmClient,
  ) {}

  // ================= Conversation =================

  async createConversation(userId: number, data: any) {
    let role: any = null;
    if (data.roleId) {
      role = await this.modelService.findOneChatRole(data.roleId);
    }

    const targetModelId = data.modelId ?? role?.modelId ?? undefined;
    const model = await this.modelService.resolveActiveModelWithKey(
      targetModelId,
      1,
    );

    return this.prisma.aiChatConversation.create({
      data: {
        userId,
        title: data.title || role?.name || '新对话',
        roleId: role?.id ?? null,
        modelId: model.id,
        model: model.model,
        knowledgeId: data.knowledgeId ?? null,
        systemMessage: data.systemMessage ?? role?.systemMessage ?? null,
        temperature: data.temperature ?? model.temperature ?? null,
        maxTokens: data.maxTokens ?? model.maxTokens ?? null,
        maxContexts: data.maxContexts ?? model.maxContexts ?? 10,
      },
    });
  }

  async getMyConversation(userId: number, id: number) {
    const conv = await this.prisma.aiChatConversation.findUnique({
      where: { id },
    });
    if (!conv) throw new NotFoundException('对话不存在');
    if (conv.userId !== userId) throw new ForbiddenException('无权访问该对话');
    return conv;
  }

  async findMyConversations(userId: number) {
    return this.prisma.aiChatConversation.findMany({
      where: { userId },
      orderBy: [{ pinned: 'desc' }, { pinnedTime: 'desc' }, { id: 'desc' }],
    });
  }

  async updateMyConversation(userId: number, data: any) {
    await this.getMyConversation(userId, data.id);
    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.pinned !== undefined) {
      updateData.pinned = data.pinned;
      updateData.pinnedTime = data.pinned ? new Date() : null;
    }
    if (data.modelId !== undefined && data.modelId !== null) {
      const model = await this.modelService.resolveActiveModelWithKey(
        data.modelId,
        1,
      );
      updateData.modelId = model.id;
      updateData.model = model.model;
    }
    if (data.roleId !== undefined) updateData.roleId = data.roleId;
    if (data.knowledgeId !== undefined) updateData.knowledgeId = data.knowledgeId;
    if (data.systemMessage !== undefined)
      updateData.systemMessage = data.systemMessage;
    if (data.temperature !== undefined) updateData.temperature = data.temperature;
    if (data.maxTokens !== undefined) updateData.maxTokens = data.maxTokens;
    if (data.maxContexts !== undefined) updateData.maxContexts = data.maxContexts;

    return this.prisma.aiChatConversation.update({
      where: { id: data.id },
      data: updateData,
    });
  }

  async deleteMyConversation(userId: number, id: number) {
    await this.getMyConversation(userId, id);
    return this.prisma.aiChatConversation.delete({ where: { id } });
  }

  // ================= Message & RAG Chat =================

  async listMessages(userId: number, conversationId: number) {
    await this.getMyConversation(userId, conversationId);
    return this.prisma.aiChatMessage.findMany({
      where: { conversationId },
      orderBy: { id: 'asc' },
    });
  }

  async clearMessages(userId: number, conversationId: number) {
    await this.getMyConversation(userId, conversationId);
    return this.prisma.aiChatMessage.deleteMany({ where: { conversationId } });
  }

  private async prepareChatCompletionContext(
    userId: number,
    data: {
      conversationId: number;
      content: string;
      useContext?: boolean;
      knowledgeId?: number | null;
    },
  ) {
    const conv = await this.getMyConversation(userId, data.conversationId);
    const model = await this.modelService.resolveActiveModelWithKey(
      conv.modelId,
      1,
    );

    const effectiveKnowledgeId = data.knowledgeId ?? conv.knowledgeId;
    const retrievedSegments = effectiveKnowledgeId
      ? await this.knowledgeService.retrieveSegments(
          effectiveKnowledgeId,
          data.content,
        )
      : [];

    const messages: LlmChatMessage[] = [];
    const systemParts: string[] = [];
    if (conv.systemMessage) {
      systemParts.push(conv.systemMessage);
    }
    if (retrievedSegments.length > 0) {
      const refs = retrievedSegments
        .map((seg, i) => `[${i + 1}] ${seg.content}`)
        .join('\n');
      systemParts.push(
        `【参考知识库片段】\n请优先参考以下检索内容回答用户问题：\n${refs}`,
      );
    }
    if (systemParts.length > 0) {
      messages.push({ role: 'system', content: systemParts.join('\n\n') });
    }

    const useContext = data.useContext !== false;
    const maxContexts = conv.maxContexts ?? 10;
    if (useContext && maxContexts > 0) {
      const history = await this.prisma.aiChatMessage.findMany({
        where: { conversationId: conv.id },
        orderBy: { id: 'desc' },
        take: maxContexts,
      });
      for (const msg of history.reverse()) {
        if (msg.type === 'user' || msg.type === 'assistant') {
          messages.push({
            role: msg.type,
            content: msg.content,
          });
        }
      }
    }

    messages.push({ role: 'user', content: data.content });

    const userMessage = await this.prisma.aiChatMessage.create({
      data: {
        conversationId: conv.id,
        userId,
        roleId: conv.roleId,
        type: 'user',
        model: model.model,
        modelId: model.id,
        content: data.content,
        useContext,
      },
    });

    return {
      conv,
      model,
      messages,
      userMessage,
      segmentIds: retrievedSegments.map((s) => s.id),
      retrievedSegments,
    };
  }

  async sendMessage(
    userId: number,
    data: {
      conversationId: number;
      content: string;
      useContext?: boolean;
      knowledgeId?: number | null;
    },
  ) {
    const ctx = await this.prepareChatCompletionContext(userId, data);

    const replyContent = await this.llmClient.chatCompletion({
      platform: ctx.model.apiKey.platform,
      apiKey: ctx.model.apiKey.apiKey,
      baseUrl: ctx.model.apiKey.url,
      model: ctx.model.model,
      messages: ctx.messages,
      temperature: ctx.conv.temperature ?? ctx.model.temperature,
      maxTokens: ctx.conv.maxTokens ?? ctx.model.maxTokens,
    });

    const assistantMessage = await this.prisma.aiChatMessage.create({
      data: {
        conversationId: ctx.conv.id,
        replyId: ctx.userMessage.id,
        userId,
        roleId: ctx.conv.roleId,
        type: 'assistant',
        model: ctx.model.model,
        modelId: ctx.model.id,
        content: replyContent,
        useContext: data.useContext !== false,
        segmentIds: ctx.segmentIds.length > 0 ? ctx.segmentIds : undefined,
      },
    });

    return {
      send: ctx.userMessage,
      receive: assistantMessage,
      segments: ctx.retrievedSegments,
    };
  }

  async sendMessageStream(
    userId: number,
    data: {
      conversationId: number;
      content: string;
      useContext?: boolean;
      knowledgeId?: number | null;
    },
    onChunk: (chunk: string) => void,
  ) {
    const ctx = await this.prepareChatCompletionContext(userId, data);

    const replyContent = await this.llmClient.chatCompletionStream(
      {
        platform: ctx.model.apiKey.platform,
        apiKey: ctx.model.apiKey.apiKey,
        baseUrl: ctx.model.apiKey.url,
        model: ctx.model.model,
        messages: ctx.messages,
        temperature: ctx.conv.temperature ?? ctx.model.temperature,
        maxTokens: ctx.conv.maxTokens ?? ctx.model.maxTokens,
      },
      onChunk,
    );

    const assistantMessage = await this.prisma.aiChatMessage.create({
      data: {
        conversationId: ctx.conv.id,
        replyId: ctx.userMessage.id,
        userId,
        roleId: ctx.conv.roleId,
        type: 'assistant',
        model: ctx.model.model,
        modelId: ctx.model.id,
        content: replyContent,
        useContext: data.useContext !== false,
        segmentIds: ctx.segmentIds.length > 0 ? ctx.segmentIds : undefined,
      },
    });

    return {
      send: ctx.userMessage,
      receive: assistantMessage,
      segments: ctx.retrievedSegments,
    };
  }
}
