import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

export const AI_PLATFORMS = [
  'OPENAI',
  'DEEPSEEK',
  'QWEN',
  'GEMINI',
  'ANTHROPIC',
  'MOCK',
] as const;

// ================= API Key =================

export const AiApiKeyQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  platform: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class AiApiKeyQueryDto extends createZodDto(AiApiKeyQuerySchema) {}

export const CreateAiApiKeySchema = z.object({
  name: z.string({ error: '名称不能为空' }).min(1).max(100),
  apiKey: z.string({ error: 'API Key 不能为空' }).min(1).max(500),
  platform: z.enum(AI_PLATFORMS),
  url: z.string().max(500).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateAiApiKeyDto extends createZodDto(CreateAiApiKeySchema) {}

export const UpdateAiApiKeySchema = CreateAiApiKeySchema.partial();
export class UpdateAiApiKeyDto extends createZodDto(UpdateAiApiKeySchema) {}

// ================= Model =================

export const AiModelQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  model: z.string().optional(),
  platform: z.string().optional(),
  type: z.coerce.number().int().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class AiModelQueryDto extends createZodDto(AiModelQuerySchema) {}

export const CreateAiModelSchema = z.object({
  keyId: z.coerce.number().int({ error: 'API Key ID 不能为空' }),
  name: z.string({ error: '模型名称不能为空' }).min(1).max(100),
  model: z.string({ error: '模型标识不能为空' }).min(1).max(100),
  platform: z.enum(AI_PLATFORMS),
  type: z.coerce.number().int().min(1).max(3).optional().default(1),
  sort: z.coerce.number().int().optional().default(0),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  temperature: z.coerce.number().min(0).max(2).nullable().optional(),
  maxTokens: z.coerce.number().int().positive().nullable().optional(),
  maxContexts: z.coerce.number().int().min(0).max(50).optional().default(10),
});
export class CreateAiModelDto extends createZodDto(CreateAiModelSchema) {}

export const UpdateAiModelSchema = CreateAiModelSchema.partial();
export class UpdateAiModelDto extends createZodDto(UpdateAiModelSchema) {}

// ================= Chat Role =================

export const AiChatRoleQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  category: z.string().optional(),
  publicStatus: z.coerce.boolean().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class AiChatRoleQueryDto extends createZodDto(AiChatRoleQuerySchema) {}

export const CreateAiChatRoleSchema = z.object({
  modelId: z.coerce.number().int().nullable().optional(),
  name: z.string({ error: '角色名称不能为空' }).min(1).max(100),
  avatar: z.string().max(500).nullable().optional(),
  category: z.string().max(64).nullable().optional(),
  sort: z.coerce.number().int().optional().default(0),
  description: z.string().max(500).nullable().optional(),
  systemMessage: z.string().nullable().optional(),
  publicStatus: z.boolean().optional().default(true),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateAiChatRoleDto extends createZodDto(CreateAiChatRoleSchema) {}

export const UpdateAiChatRoleSchema = CreateAiChatRoleSchema.partial();
export class UpdateAiChatRoleDto extends createZodDto(UpdateAiChatRoleSchema) {}

// ================= Conversation & Message =================

export const CreateAiConversationSchema = z.object({
  roleId: z.coerce.number().int().nullable().optional(),
  modelId: z.coerce.number().int().nullable().optional(),
  knowledgeId: z.coerce.number().int().nullable().optional(),
  title: z.string().min(1).max(200).optional(),
  systemMessage: z.string().nullable().optional(),
  temperature: z.coerce.number().min(0).max(2).nullable().optional(),
  maxTokens: z.coerce.number().int().positive().nullable().optional(),
  maxContexts: z.coerce.number().int().min(0).max(50).optional().default(10),
});
export class CreateAiConversationDto extends createZodDto(CreateAiConversationSchema) {}

export const UpdateAiConversationSchema = z.object({
  id: z.coerce.number().int(),
  title: z.string().min(1).max(200).optional(),
  pinned: z.boolean().optional(),
  modelId: z.coerce.number().int().nullable().optional(),
  roleId: z.coerce.number().int().nullable().optional(),
  knowledgeId: z.coerce.number().int().nullable().optional(),
  systemMessage: z.string().nullable().optional(),
  temperature: z.coerce.number().min(0).max(2).nullable().optional(),
  maxTokens: z.coerce.number().int().positive().nullable().optional(),
  maxContexts: z.coerce.number().int().min(0).max(50).optional(),
});
export class UpdateAiConversationDto extends createZodDto(UpdateAiConversationSchema) {}

export const SendAiChatMessageSchema = z.object({
  conversationId: z.coerce.number().int({ error: '会话 ID 不能为空' }),
  content: z.string({ error: '消息内容不能为空' }).min(1).max(20000),
  useContext: z.boolean().optional().default(true),
  knowledgeId: z.coerce.number().int().nullable().optional(),
});
export class SendAiChatMessageDto extends createZodDto(SendAiChatMessageSchema) {}

// ================= Knowledge =================

export const AiKnowledgeQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class AiKnowledgeQueryDto extends createZodDto(AiKnowledgeQuerySchema) {}

export const CreateAiKnowledgeSchema = z.object({
  name: z.string({ error: '知识库名称不能为空' }).min(1).max(128),
  description: z.string().max(1000).nullable().optional(),
  embeddingModelId: z.coerce.number().int().nullable().optional(),
  topK: z.coerce.number().int().min(1).max(20).optional().default(3),
  similarityThreshold: z.coerce.number().min(0).max(1).optional().default(0.1),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateAiKnowledgeDto extends createZodDto(CreateAiKnowledgeSchema) {}

export const UpdateAiKnowledgeSchema = CreateAiKnowledgeSchema.partial();
export class UpdateAiKnowledgeDto extends createZodDto(UpdateAiKnowledgeSchema) {}

export const AiKnowledgeDocumentQuerySchema = PaginationQuerySchema.extend({
  knowledgeId: z.coerce.number().int({ error: '知识库 ID 不能为空' }),
  name: z.string().optional(),
});
export class AiKnowledgeDocumentQueryDto extends createZodDto(AiKnowledgeDocumentQuerySchema) {}

export const CreateAiDocumentSchema = z.object({
  knowledgeId: z.coerce.number().int({ error: '知识库 ID 不能为空' }),
  name: z.string({ error: '文档名称不能为空' }).min(1).max(255),
  url: z.string().max(1000).nullable().optional(),
  content: z.string({ error: '文档内容不能为空' }).min(1),
  segmentMaxTokens: z.coerce.number().int().min(100).max(4000).optional().default(500),
});
export class CreateAiDocumentDto extends createZodDto(CreateAiDocumentSchema) {}

export const UpdateAiDocumentStatusSchema = z.object({
  status: z.enum(CommonStatus),
});
export class UpdateAiDocumentStatusDto extends createZodDto(UpdateAiDocumentStatusSchema) {}

export const AiKnowledgeSegmentQuerySchema = PaginationQuerySchema.extend({
  knowledgeId: z.coerce.number().int().optional(),
  documentId: z.coerce.number().int().optional(),
  content: z.string().optional(),
});
export class AiKnowledgeSegmentQueryDto extends createZodDto(AiKnowledgeSegmentQuerySchema) {}

export const CreateAiSegmentSchema = z.object({
  knowledgeId: z.coerce.number().int(),
  documentId: z.coerce.number().int(),
  content: z.string().min(1),
});
export class CreateAiSegmentDto extends createZodDto(CreateAiSegmentSchema) {}

export const UpdateAiSegmentSchema = z.object({
  content: z.string().min(1).optional(),
  status: z.enum(CommonStatus).optional(),
});
export class UpdateAiSegmentDto extends createZodDto(UpdateAiSegmentSchema) {}

export const SearchAiKnowledgeSchema = z.object({
  knowledgeId: z.coerce.number().int(),
  content: z.string().min(1),
  topK: z.coerce.number().int().min(1).max(20).optional(),
});
export class SearchAiKnowledgeDto extends createZodDto(SearchAiKnowledgeSchema) {}

// ================= Write & Image =================

export const AiWriteQuerySchema = PaginationQuerySchema.extend({
  type: z.coerce.number().int().optional(),
  prompt: z.string().optional(),
});
export class AiWriteQueryDto extends createZodDto(AiWriteQuerySchema) {}

export const GenerateAiWriteSchema = z.object({
  type: z.coerce.number().int().min(1).max(2).optional().default(1),
  modelId: z.coerce.number().int().nullable().optional(),
  prompt: z.string({ error: '写作提示词不能为空' }).min(1).max(10000),
  originalContent: z.string().max(10000).nullable().optional(),
  length: z.coerce.number().int().optional(),
  format: z.coerce.number().int().optional(),
  tone: z.coerce.number().int().optional(),
  language: z.coerce.number().int().optional(),
});
export class GenerateAiWriteDto extends createZodDto(GenerateAiWriteSchema) {}

export const AiImageQuerySchema = PaginationQuerySchema.extend({
  prompt: z.string().optional(),
  status: z.coerce.number().int().optional(),
});
export class AiImageQueryDto extends createZodDto(AiImageQuerySchema) {}

export const GenerateAiImageSchema = z.object({
  modelId: z.coerce.number().int().nullable().optional(),
  prompt: z.string({ error: '绘图提示词不能为空' }).min(1).max(2000),
  width: z.coerce.number().int().min(256).max(2048).optional().default(1024),
  height: z.coerce.number().int().min(256).max(2048).optional().default(1024),
  options: z.record(z.string(), z.any()).optional(),
});
export class GenerateAiImageDto extends createZodDto(GenerateAiImageSchema) {}
