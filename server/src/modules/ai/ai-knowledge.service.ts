import { Injectable, NotFoundException } from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

export interface RetrievedSegment {
  id: number;
  knowledgeId: number;
  documentId: number;
  content: string;
  score: number;
  retrievalCount: number;
}

@Injectable()
export class AiKnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  splitContentIntoSegments(content: string, maxChars = 500): string[] {
    const clean = (content || '').replace(/\r\n/g, '\n').trim();
    if (!clean) return [];

    const safeMax = Math.max(100, Math.min(4000, maxChars || 500));
    if (clean.length <= safeMax) {
      return [clean];
    }

    const overlap = Math.min(50, Math.floor(safeMax * 0.1));
    const segments: string[] = [];
    let start = 0;

    while (start < clean.length) {
      let end = Math.min(clean.length, start + safeMax);
      if (end < clean.length) {
        const lastBreak = Math.max(
          clean.lastIndexOf('\n', end),
          clean.lastIndexOf('。', end),
          clean.lastIndexOf('. ', end),
        );
        if (lastBreak > start + safeMax * 0.4) {
          end = lastBreak + 1;
        }
      }
      const chunk = clean.slice(start, end).trim();
      if (chunk) {
        segments.push(chunk);
      }
      if (end >= clean.length) break;
      start = Math.max(start + 1, end - overlap);
    }

    return segments;
  }

  tokenize(text: string): string[] {
    const lower = (text || '').toLowerCase();
    const tokens = new Set<string>();

    // 提取英文与数字词元
    const asciiMatches = lower.match(/[a-z0-9_]{2,}/g) || [];
    for (const token of asciiMatches) {
      tokens.add(token);
    }

    // 提取中文字符并构建单字 + 2-gram 词元，提升中文匹配精度
    const cjkChars = lower.match(/[\u4e00-\u9fa5]/g) || [];
    for (let i = 0; i < cjkChars.length; i++) {
      tokens.add(cjkChars[i]);
      if (i + 1 < cjkChars.length) {
        tokens.add(cjkChars[i] + cjkChars[i + 1]);
      }
    }

    return Array.from(tokens);
  }

  computeSimilarityScore(queryTokens: string[], content: string): number {
    if (queryTokens.length === 0 || !content) return 0;
    const lowerContent = content.toLowerCase();
    let hitWeight = 0;
    let totalWeight = 0;

    for (const token of queryTokens) {
      const weight = token.length >= 2 ? 2 : 1;
      totalWeight += weight;
      if (lowerContent.includes(token)) {
        hitWeight += weight;
      }
    }

    if (totalWeight === 0) return 0;
    return Number((hitWeight / totalWeight).toFixed(4));
  }

  // ================= Knowledge CRUD =================

  async findAllKnowledge(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'aiKnowledge', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findSimpleKnowledge() {
    return this.prisma.aiKnowledge.findMany({
      where: { status: CommonStatus.ENABLE },
      select: { id: true, name: true },
      orderBy: { id: 'desc' },
    });
  }

  async findOneKnowledge(id: number) {
    const knowledge = await this.prisma.aiKnowledge.findUnique({ where: { id } });
    if (!knowledge) throw new NotFoundException('知识库不存在');
    return knowledge;
  }

  async createKnowledge(userId: number, data: any) {
    return this.prisma.aiKnowledge.create({
      data: {
        userId,
        name: data.name,
        description: data.description ?? null,
        embeddingModelId: data.embeddingModelId ?? null,
        topK: data.topK ?? 3,
        similarityThreshold: data.similarityThreshold ?? 0.1,
        status: data.status ?? CommonStatus.ENABLE,
      },
    });
  }

  async updateKnowledge(id: number, data: any) {
    await this.findOneKnowledge(id);
    return this.prisma.aiKnowledge.update({ where: { id }, data });
  }

  async removeKnowledge(id: number) {
    await this.findOneKnowledge(id);
    return this.prisma.aiKnowledge.delete({ where: { id } });
  }

  // ================= Document & Segment =================

  async findDocuments(query: any) {
    const where: any = { knowledgeId: Number(query.knowledgeId) };
    if (query?.name) where.name = { contains: query.name };

    return paginateQuery(this.prisma, 'aiKnowledgeDocument', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createDocument(data: {
    knowledgeId: number;
    name: string;
    url?: string | null;
    content: string;
    segmentMaxTokens?: number;
  }) {
    await this.findOneKnowledge(data.knowledgeId);
    const maxTokens = data.segmentMaxTokens ?? 500;
    const chunks = this.splitContentIntoSegments(data.content, maxTokens);

    return this.prisma.$transaction(async (tx) => {
      const doc = await tx.aiKnowledgeDocument.create({
        data: {
          knowledgeId: data.knowledgeId,
          name: data.name,
          url: data.url ?? null,
          content: data.content,
          contentLength: data.content.length,
          tokens: data.content.length,
          segmentMaxTokens: maxTokens,
          status: CommonStatus.ENABLE,
        },
      });

      if (chunks.length > 0) {
        await tx.aiKnowledgeSegment.createMany({
          data: chunks.map((chunk) => ({
            knowledgeId: data.knowledgeId,
            documentId: doc.id,
            content: chunk,
            contentLength: chunk.length,
            tokens: chunk.length,
            status: CommonStatus.ENABLE,
          })),
        });
      }

      return { ...doc, segmentCount: chunks.length };
    });
  }

  async updateDocumentStatus(id: number, status: CommonStatus) {
    const doc = await this.prisma.aiKnowledgeDocument.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('知识库文档不存在');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.aiKnowledgeDocument.update({
        where: { id },
        data: { status },
      });
      await tx.aiKnowledgeSegment.updateMany({
        where: { documentId: id },
        data: { status },
      });
      return updated;
    });
  }

  async removeDocument(id: number) {
    const doc = await this.prisma.aiKnowledgeDocument.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('知识库文档不存在');
    return this.prisma.aiKnowledgeDocument.delete({ where: { id } });
  }

  async findSegments(query: any) {
    const where: any = {};
    if (query?.knowledgeId) where.knowledgeId = Number(query.knowledgeId);
    if (query?.documentId) where.documentId = Number(query.documentId);
    if (query?.content) where.content = { contains: query.content };

    return paginateQuery(this.prisma, 'aiKnowledgeSegment', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createSegment(data: {
    knowledgeId: number;
    documentId: number;
    content: string;
  }) {
    await this.findOneKnowledge(data.knowledgeId);
    const doc = await this.prisma.aiKnowledgeDocument.findUnique({
      where: { id: data.documentId },
    });
    if (!doc || doc.knowledgeId !== data.knowledgeId) {
      throw new NotFoundException('关联文档不存在');
    }

    return this.prisma.aiKnowledgeSegment.create({
      data: {
        knowledgeId: data.knowledgeId,
        documentId: data.documentId,
        content: data.content,
        contentLength: data.content.length,
        tokens: data.content.length,
        status: CommonStatus.ENABLE,
      },
    });
  }

  async updateSegment(
    id: number,
    data: { content?: string; status?: CommonStatus },
  ) {
    const seg = await this.prisma.aiKnowledgeSegment.findUnique({ where: { id } });
    if (!seg) throw new NotFoundException('知识库分段不存在');

    return this.prisma.aiKnowledgeSegment.update({
      where: { id },
      data: {
        ...(data.content !== undefined
          ? {
              content: data.content,
              contentLength: data.content.length,
              tokens: data.content.length,
            }
          : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });
  }

  async removeSegment(id: number) {
    const seg = await this.prisma.aiKnowledgeSegment.findUnique({ where: { id } });
    if (!seg) throw new NotFoundException('知识库分段不存在');
    return this.prisma.aiKnowledgeSegment.delete({ where: { id } });
  }

  // ================= Retrieval =================

  async retrieveSegments(
    knowledgeId: number,
    query: string,
    overrideTopK?: number,
  ): Promise<RetrievedSegment[]> {
    const knowledge = await this.findOneKnowledge(knowledgeId);
    if (knowledge.status !== CommonStatus.ENABLE) {
      return [];
    }

    const queryTokens = this.tokenize(query);
    if (queryTokens.length === 0) {
      return [];
    }

    const candidates = await this.prisma.aiKnowledgeSegment.findMany({
      where: {
        knowledgeId,
        status: CommonStatus.ENABLE,
      },
      select: {
        id: true,
        knowledgeId: true,
        documentId: true,
        content: true,
        retrievalCount: true,
      },
    });

    const topK = overrideTopK ?? knowledge.topK ?? 3;
    const threshold = knowledge.similarityThreshold ?? 0.1;

    const scored = candidates
      .map((seg) => ({
        ...seg,
        score: this.computeSimilarityScore(queryTokens, seg.content),
      }))
      .filter((seg) => seg.score >= threshold)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    if (scored.length > 0) {
      const segIds = scored.map((s) => s.id);
      const docIds = Array.from(new Set(scored.map((s) => s.documentId)));
      await Promise.all([
        this.prisma.aiKnowledgeSegment.updateMany({
          where: { id: { in: segIds } },
          data: { retrievalCount: { increment: 1 } },
        }),
        this.prisma.aiKnowledgeDocument.updateMany({
          where: { id: { in: docIds } },
          data: { retrievalCount: { increment: 1 } },
        }),
      ]);
    }

    return scored;
  }
}
