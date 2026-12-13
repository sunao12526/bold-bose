export type CommonStatus = 'ENABLE' | 'DISABLE';

export interface SimpleAiModel {
  id: number;
  name: string;
  model: string;
  platform: string;
  type: number;
}

export interface SimpleAiKnowledge {
  id: number;
  name: string;
}

export interface AiKnowledgeRecord {
  id: number;
  userId: number;
  name: string;
  description?: string | null;
  embeddingModelId?: number | null;
  topK: number;
  similarityThreshold: number;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AiKnowledgeDocumentRecord {
  id: number;
  knowledgeId: number;
  name: string;
  url?: string | null;
  content: string;
  contentLength: number;
  tokens: number;
  segmentMaxTokens: number;
  retrievalCount: number;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
  segmentCount?: number;
}

export interface AiKnowledgeSegmentRecord {
  id: number;
  knowledgeId: number;
  documentId: number;
  content: string;
  contentLength: number;
  tokens: number;
  retrievalCount: number;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RetrievedSegmentRecord {
  id: number;
  knowledgeId: number;
  documentId: number;
  content: string;
  score: number;
  retrievalCount: number;
}
