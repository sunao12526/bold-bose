import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

const OptionalDateString = (label: string) =>
  z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: `${label}格式不正确`,
    })
    .nullable()
    .optional();

// ================= Project & Iteration & WorkItem =================

export const PmsProjectQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.coerce.number().int().optional(),
});
export class PmsProjectQueryDto extends createZodDto(PmsProjectQuerySchema) {}

export const CreatePmsProjectSchema = z.object({
  code: z.string().min(1).max(64),
  name: z.string().min(1).max(128),
  description: z.string().max(500).nullable().optional(),
  startDate: OptionalDateString('开始日期'),
  endDate: OptionalDateString('结束日期'),
});
export class CreatePmsProjectDto extends createZodDto(CreatePmsProjectSchema) {}

export const UpdatePmsProjectSchema = CreatePmsProjectSchema.partial().extend({
  status: z.coerce.number().int().min(10).max(30).optional(),
});
export class UpdatePmsProjectDto extends createZodDto(UpdatePmsProjectSchema) {}

export const PmsProjectMemberSchema = z.object({
  userId: z.coerce.number().int(),
  role: z.coerce.number().int().min(1).max(3).optional().default(1),
});
export class PmsProjectMemberDto extends createZodDto(PmsProjectMemberSchema) {}

export const CreatePmsIterationSchema = z.object({
  projectId: z.coerce.number().int(),
  name: z.string().min(1).max(100),
  goal: z.string().max(500).nullable().optional(),
  startDate: OptionalDateString('开始日期'),
  endDate: OptionalDateString('结束日期'),
});
export class CreatePmsIterationDto extends createZodDto(CreatePmsIterationSchema) {}

export const PmsIterationStatusSchema = z.object({
  status: z.coerce.number().int().min(0).max(2),
});
export class PmsIterationStatusDto extends createZodDto(PmsIterationStatusSchema) {}

export const PmsWorkItemQuerySchema = PaginationQuerySchema.extend({
  projectId: z.coerce.number().int().optional(),
  iterationId: z.coerce.number().int().optional(),
  type: z.coerce.number().int().optional(),
  status: z.coerce.number().int().optional(),
  title: z.string().optional(),
});
export class PmsWorkItemQueryDto extends createZodDto(PmsWorkItemQuerySchema) {}

export const CreatePmsWorkItemSchema = z.object({
  projectId: z.coerce.number().int(),
  iterationId: z.coerce.number().int().nullable().optional(),
  type: z.coerce.number().int().min(1).max(3).optional().default(2),
  title: z.string().min(1).max(200),
  description: z.string().nullable().optional(),
  priority: z.coerce.number().int().min(1).max(4).optional().default(2),
  assigneeUserId: z.coerce.number().int().nullable().optional(),
  estimatedHours: z.coerce.number().min(0).optional().default(0),
  dueDate: OptionalDateString('截止日期'),
});
export class CreatePmsWorkItemDto extends createZodDto(CreatePmsWorkItemSchema) {}

export const PmsWorkItemStatusSchema = z.object({
  status: z.coerce.number().int().refine((v) => [10, 20, 30, 40].includes(v), {
    message: '状态仅支持 10/20/30/40',
  }),
});
export class PmsWorkItemStatusDto extends createZodDto(PmsWorkItemStatusSchema) {}

export const PmsWorkLogSchema = z.object({
  hours: z.coerce.number().positive(),
  content: z.string().max(500).optional(),
});
export class PmsWorkLogDto extends createZodDto(PmsWorkLogSchema) {}

// ================= Knowledge Library & Document =================

export const CreatePmsKnowledgeLibrarySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).nullable().optional(),
  isPublic: z.boolean().optional().default(false),
});
export class CreatePmsKnowledgeLibraryDto extends createZodDto(CreatePmsKnowledgeLibrarySchema) {}

export const PmsKnowledgeDocQuerySchema = PaginationQuerySchema.extend({
  libraryId: z.coerce.number().int().optional(),
  title: z.string().optional(),
});
export class PmsKnowledgeDocQueryDto extends createZodDto(PmsKnowledgeDocQuerySchema) {}

export const CreatePmsKnowledgeDocSchema = z.object({
  libraryId: z.coerce.number().int(),
  parentId: z.coerce.number().int().optional().default(0),
  title: z.string().min(1).max(200),
  content: z.string().min(1),
});
export class CreatePmsKnowledgeDocDto extends createZodDto(CreatePmsKnowledgeDocSchema) {}

export const UpdatePmsKnowledgeDocSchema = CreatePmsKnowledgeDocSchema.omit({ libraryId: true }).partial();
export class UpdatePmsKnowledgeDocDto extends createZodDto(UpdatePmsKnowledgeDocSchema) {}
