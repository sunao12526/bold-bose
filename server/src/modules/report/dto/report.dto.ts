import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

// ================= GoView Project =================

export const GoViewProjectQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class GoViewProjectQueryDto extends createZodDto(GoViewProjectQuerySchema) {}

export const CreateGoViewProjectSchema = z.object({
  name: z.string({ error: '项目名称不能为空' }).min(1).max(100),
  picUrl: z.string().max(500).nullable().optional(),
  content: z.string().nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateGoViewProjectDto extends createZodDto(CreateGoViewProjectSchema) {}

export const UpdateGoViewProjectSchema = CreateGoViewProjectSchema.partial().extend({
  id: z.coerce.number().int({ error: '项目 ID 不能为空' }),
});
export class UpdateGoViewProjectDto extends createZodDto(UpdateGoViewProjectSchema) {}

// ================= GoView Data =================

export const GoViewDataBySqlSchema = z.object({
  sql: z.string({ error: 'SQL 语句不能为空' }).min(1).max(4000),
});
export class GoViewDataBySqlDto extends createZodDto(GoViewDataBySqlSchema) {}

// ================= Report File =================

export const ReportFileQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class ReportFileQueryDto extends createZodDto(ReportFileQuerySchema) {}

export const CreateReportFileSchema = z.object({
  name: z.string({ error: '报表名称不能为空' }).min(1).max(128),
  content: z.string({ error: '报表内容不能为空' }).min(1),
  remark: z.string().max(500).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateReportFileDto extends createZodDto(CreateReportFileSchema) {}

export const UpdateReportFileSchema = CreateReportFileSchema.partial();
export class UpdateReportFileDto extends createZodDto(UpdateReportFileSchema) {}
