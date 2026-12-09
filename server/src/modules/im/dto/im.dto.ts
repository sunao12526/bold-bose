import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

// ================= Friend =================

export const CreateImFriendRequestSchema = z.object({
  toUserId: z.coerce.number().int(),
  message: z.string().max(255).optional(),
});
export class CreateImFriendRequestDto extends createZodDto(CreateImFriendRequestSchema) {}

export const HandleImFriendRequestSchema = z.object({
  approved: z.boolean(),
});
export class HandleImFriendRequestDto extends createZodDto(HandleImFriendRequestSchema) {}

export const UpdateImFriendSchema = z.object({
  friendUserId: z.coerce.number().int(),
  remark: z.string().max(100).nullable().optional(),
  pinned: z.boolean().optional(),
  muted: z.boolean().optional(),
  blocked: z.boolean().optional(),
});
export class UpdateImFriendDto extends createZodDto(UpdateImFriendSchema) {}

// ================= Group =================

export const CreateImGroupSchema = z.object({
  name: z.string().min(1).max(100),
  avatar: z.string().max(500).nullable().optional(),
  notice: z.string().max(500).nullable().optional(),
  maxMembers: z.coerce.number().int().min(2).max(2000).optional().default(200),
  memberUserIds: z.array(z.coerce.number().int()).optional().default([]),
});
export class CreateImGroupDto extends createZodDto(CreateImGroupSchema) {}

export const UpdateImGroupSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  avatar: z.string().max(500).nullable().optional(),
  notice: z.string().max(500).nullable().optional(),
  mutedAll: z.boolean().optional(),
});
export class UpdateImGroupDto extends createZodDto(UpdateImGroupSchema) {}

export const ImGroupInviteSchema = z.object({
  userIds: z.array(z.coerce.number().int()).min(1),
});
export class ImGroupInviteDto extends createZodDto(ImGroupInviteSchema) {}

export const ImGroupMuteMemberSchema = z.object({
  userId: z.coerce.number().int(),
  muted: z.boolean(),
  minutes: z.coerce.number().int().min(1).optional(),
});
export class ImGroupMuteMemberDto extends createZodDto(ImGroupMuteMemberSchema) {}

// ================= Message & Sensitive Word =================

export const ImPrivateMessageQuerySchema = PaginationQuerySchema.extend({
  peerUserId: z.coerce.number().int(),
});
export class ImPrivateMessageQueryDto extends createZodDto(ImPrivateMessageQuerySchema) {}

export const SendImPrivateMessageSchema = z.object({
  toUserId: z.coerce.number().int(),
  msgType: z.coerce.number().int().min(1).max(4).optional().default(1),
  content: z.string().min(1).max(5000),
  extra: z.record(z.string(), z.any()).optional(),
});
export class SendImPrivateMessageDto extends createZodDto(SendImPrivateMessageSchema) {}

export const ImGroupMessageQuerySchema = PaginationQuerySchema.extend({
  groupId: z.coerce.number().int(),
});
export class ImGroupMessageQueryDto extends createZodDto(ImGroupMessageQuerySchema) {}

export const SendImGroupMessageSchema = z.object({
  groupId: z.coerce.number().int(),
  msgType: z.coerce.number().int().min(1).max(4).optional().default(1),
  content: z.string().min(1).max(5000),
  extra: z.record(z.string(), z.any()).optional(),
});
export class SendImGroupMessageDto extends createZodDto(SendImGroupMessageSchema) {}

export const MarkImConversationReadSchema = z.object({
  conversationType: z.coerce.number().int().min(1).max(2),
  targetId: z.coerce.number().int(),
  lastReadMsgId: z.coerce.number().int().min(1),
});
export class MarkImConversationReadDto extends createZodDto(MarkImConversationReadSchema) {}

export const ImSensitiveWordQuerySchema = PaginationQuerySchema.extend({
  word: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class ImSensitiveWordQueryDto extends createZodDto(ImSensitiveWordQuerySchema) {}

export const CreateImSensitiveWordSchema = z.object({
  word: z.string().min(1).max(100),
  replaceTo: z.string().max(32).optional().default('***'),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateImSensitiveWordDto extends createZodDto(CreateImSensitiveWordSchema) {}

export const UpdateImSensitiveWordSchema = CreateImSensitiveWordSchema.partial();
export class UpdateImSensitiveWordDto extends createZodDto(UpdateImSensitiveWordSchema) {}
