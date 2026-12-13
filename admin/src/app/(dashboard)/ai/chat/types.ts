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

export interface AiChatRoleRecord {
  id: number;
  userId?: number | null;
  modelId?: number | null;
  name: string;
  avatar?: string | null;
  category?: string | null;
  sort: number;
  description?: string | null;
  systemMessage?: string | null;
  publicStatus: boolean;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AiChatConversationRecord {
  id: number;
  userId: number;
  title: string;
  pinned: boolean;
  pinnedTime?: string | null;
  roleId?: number | null;
  modelId?: number | null;
  model?: string | null;
  knowledgeId?: number | null;
  systemMessage?: string | null;
  temperature?: number | null;
  maxTokens?: number | null;
  maxContexts: number;
  createdAt: string;
  updatedAt: string;
}

export interface AiChatMessageRecord {
  id: number;
  conversationId: number;
  replyId?: number | null;
  userId: number;
  roleId?: number | null;
  type: 'user' | 'assistant' | 'system' | string;
  model?: string | null;
  modelId?: number | null;
  content: string;
  useContext: boolean;
  segmentIds?: number[] | null;
  createdAt: string;
}

export interface SendMessageResponse {
  send: AiChatMessageRecord;
  receive: AiChatMessageRecord;
  segments?: Array<{
    id: number;
    knowledgeId: number;
    documentId: number;
    content: string;
    score: number;
    retrievalCount: number;
  }>;
}
