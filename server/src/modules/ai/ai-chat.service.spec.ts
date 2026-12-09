import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { AiChatService } from './ai-chat.service';
import { AiKnowledgeService } from './ai-knowledge.service';
import { AiLlmClient } from './ai-llm.client';
import { AiModelService, maskApiKey } from './ai-model.service';

describe('AiChatService & AiModelService', () => {
  let chatService: AiChatService;
  let modelService: AiModelService;
  let llmClient: AiLlmClient;

  const mockPrisma = {
    aiApiKey: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    aiModel: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    aiChatConversation: {
      findUnique: jest.fn(),
    },
    aiChatMessage: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockKnowledgeService = {
    retrieveSegments: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiChatService,
        AiModelService,
        AiLlmClient,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AiKnowledgeService, useValue: mockKnowledgeService },
      ],
    }).compile();

    chatService = module.get<AiChatService>(AiChatService);
    modelService = module.get<AiModelService>(AiModelService);
    llmClient = module.get<AiLlmClient>(AiLlmClient);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('maskApiKey 与 findAllApiKeys 应对敏感密钥自动脱敏', async () => {
    expect(maskApiKey('sk-1234567890abcdef')).toBe('sk-1****cdef');
    expect(maskApiKey('mock')).toBe('mock');

    mockPrisma.aiApiKey.findMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'DeepSeek 主力',
        platform: 'DEEPSEEK',
        apiKey: 'sk-secret-9876543210',
        status: CommonStatus.ENABLE,
      },
    ]);
    mockPrisma.aiApiKey.count.mockResolvedValueOnce(1);

    const page = await modelService.findAllApiKeys({ page: 1, pageSize: 10 });
    expect(page.items[0].apiKey).toBe('sk-s****3210');
  });

  it('sendMessage 在 MOCK 模式下应检索知识库 RAG 片段并落库用户与助手消息', async () => {
    mockPrisma.aiChatConversation.findUnique.mockResolvedValueOnce({
      id: 9,
      userId: 1,
      roleId: null,
      modelId: 2,
      knowledgeId: 5,
      systemMessage: '你是专业研发助理',
      temperature: 0.7,
      maxTokens: 1000,
      maxContexts: 4,
    });
    mockPrisma.aiModel.findUnique.mockResolvedValueOnce({
      id: 2,
      name: 'MockGPT',
      model: 'mock-gpt-4o',
      status: CommonStatus.ENABLE,
      apiKey: {
        id: 1,
        platform: 'MOCK',
        apiKey: 'mock',
        url: null,
        status: CommonStatus.ENABLE,
      },
    });
    mockKnowledgeService.retrieveSegments.mockResolvedValueOnce([
      {
        id: 501,
        knowledgeId: 5,
        documentId: 20,
        content: '叶黄素酯每日推荐食用量不超过 12mg。',
        score: 0.85,
        retrievalCount: 1,
      },
    ]);
    mockPrisma.aiChatMessage.findMany.mockResolvedValueOnce([]);
    mockPrisma.aiChatMessage.create
      .mockResolvedValueOnce({
        id: 1001,
        type: 'user',
        content: '叶黄素酯每日推荐用量是多少？',
      })
      .mockResolvedValueOnce({
        id: 1002,
        type: 'assistant',
        content: '[MOCK:mock-gpt-4o] ...',
        segmentIds: [501],
      });

    const res = await chatService.sendMessage(1, {
      conversationId: 9,
      content: '叶黄素酯每日推荐用量是多少？',
    });

    expect(mockKnowledgeService.retrieveSegments).toHaveBeenCalledWith(
      5,
      '叶黄素酯每日推荐用量是多少？',
    );
    expect(res.send.id).toBe(1001);
    expect(res.receive.id).toBe(1002);
    expect(res.receive.segmentIds).toEqual([501]);
    expect(mockPrisma.aiChatMessage.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'assistant',
          replyId: 1001,
          segmentIds: [501],
          content: expect.stringContaining('[MOCK:mock-gpt-4o]'),
        }),
      }),
    );
  });

  it('真实平台调用返回非 2xx 时应直接抛出 BadRequestException，禁止静默降级伪造响应', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'invalid_api_key' } }), {
        status: 401,
      }),
    );

    await expect(
      llmClient.chatCompletion({
        platform: 'DEEPSEEK',
        apiKey: 'sk-invalid-real-key',
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: '你好' }],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
