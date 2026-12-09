import { Test, TestingModule } from '@nestjs/testing';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { AiKnowledgeService } from './ai-knowledge.service';

describe('AiKnowledgeService', () => {
  let service: AiKnowledgeService;

  const mockTx = {
    aiKnowledgeDocument: {
      create: jest.fn(),
    },
    aiKnowledgeSegment: {
      createMany: jest.fn(),
    },
  };

  const mockPrisma = {
    aiKnowledge: {
      findUnique: jest.fn(),
    },
    aiKnowledgeSegment: {
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
    aiKnowledgeDocument: {
      updateMany: jest.fn(),
    },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiKnowledgeService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AiKnowledgeService>(AiKnowledgeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('splitContentIntoSegments 应将长文本按最大长度自动切分为多段并保留上下文重叠', () => {
    const sentence = '大健康研发平台支持原料配方、工艺参数与法规标准合规检验。';
    const longText = Array(15).fill(sentence).join('');

    const segments = service.splitContentIntoSegments(longText, 120);
    expect(segments.length).toBeGreaterThan(2);
    for (const seg of segments) {
      expect(seg.length).toBeLessThanOrEqual(130);
    }
  });

  it('createDocument 应在事务中保存文档并批量生成知识库切片', async () => {
    mockPrisma.aiKnowledge.findUnique.mockResolvedValueOnce({
      id: 1,
      name: '研发规范库',
      status: CommonStatus.ENABLE,
    });
    mockTx.aiKnowledgeDocument.create.mockResolvedValueOnce({
      id: 10,
      knowledgeId: 1,
      name: 'GMP 规范.txt',
    });
    mockTx.aiKnowledgeSegment.createMany.mockResolvedValueOnce({ count: 2 });

    const doc = await service.createDocument({
      knowledgeId: 1,
      name: 'GMP 规范.txt',
      content: '第一段：保健食品原料需要检验重金属指标。' + '第二段：'.repeat(30),
      segmentMaxTokens: 100,
    });

    expect(doc.segmentCount).toBeGreaterThanOrEqual(1);
    expect(mockTx.aiKnowledgeSegment.createMany).toHaveBeenCalledTimes(1);
  });

  it('retrieveSegments 应支持中英文混合检索、按相关性排序并累加召回次数', async () => {
    mockPrisma.aiKnowledge.findUnique.mockResolvedValueOnce({
      id: 1,
      status: CommonStatus.ENABLE,
      topK: 2,
      similarityThreshold: 0.2,
    });
    mockPrisma.aiKnowledgeSegment.findMany.mockResolvedValueOnce([
      {
        id: 101,
        knowledgeId: 1,
        documentId: 10,
        content: '今日天气晴朗，适合出门散步。',
        retrievalCount: 0,
      },
      {
        id: 102,
        knowledgeId: 1,
        documentId: 11,
        content: '胶原蛋白肽 Collagens 需要经过微生物与重金属检测报告认证。',
        retrievalCount: 1,
      },
      {
        id: 103,
        knowledgeId: 1,
        documentId: 12,
        content: '普通仓储温度要求为 15-25 度。',
        retrievalCount: 0,
      },
    ]);
    mockPrisma.aiKnowledgeSegment.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.aiKnowledgeDocument.updateMany.mockResolvedValueOnce({ count: 1 });

    const hits = await service.retrieveSegments(
      1,
      '胶原蛋白肽 重金属检测 Collagens',
    );

    expect(hits).toHaveLength(1);
    expect(hits[0].id).toBe(102);
    expect(hits[0].score).toBeGreaterThanOrEqual(0.5);
    expect(mockPrisma.aiKnowledgeSegment.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [102] } },
      data: { retrievalCount: { increment: 1 } },
    });
    expect(mockPrisma.aiKnowledgeDocument.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [11] } },
      data: { retrievalCount: { increment: 1 } },
    });
  });
});
