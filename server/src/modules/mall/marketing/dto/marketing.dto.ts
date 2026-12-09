import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../../shared/dto/pagination.dto';

export const DateStringSchema = (label: string) =>
  z
    .string({ error: `${label}格式不正确` })
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: `${label}格式不正确`,
    });

// ================= Seckill =================

export const MallSeckillConfigQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class MallSeckillConfigQueryDto extends createZodDto(MallSeckillConfigQuerySchema) {}

export const CreateMallSeckillConfigSchema = z.object({
  name: z.string().min(1).max(100),
  startTime: z.string().min(1).max(16),
  endTime: z.string().min(1).max(16),
  sliderPicUrls: z.array(z.string()).optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateMallSeckillConfigDto extends createZodDto(CreateMallSeckillConfigSchema) {}

export const UpdateMallSeckillConfigSchema = CreateMallSeckillConfigSchema.partial();
export class UpdateMallSeckillConfigDto extends createZodDto(UpdateMallSeckillConfigSchema) {}

export const MallSeckillProductSchema = z.object({
  skuId: z.coerce.number().int(),
  seckillPrice: z.coerce.number().int().min(1),
  stock: z.coerce.number().int().min(0),
});

export const MallSeckillActivityQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
  configId: z.coerce.number().int().optional(),
});
export class MallSeckillActivityQueryDto extends createZodDto(MallSeckillActivityQuerySchema) {}

export const CreateMallSeckillActivitySchema = z.object({
  spuId: z.coerce.number().int(),
  name: z.string().min(1).max(128),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  remark: z.string().max(500).nullable().optional(),
  startTime: DateStringSchema('开始时间'),
  endTime: DateStringSchema('结束时间'),
  sort: z.coerce.number().int().optional().default(0),
  configIds: z.array(z.coerce.number().int()).min(1),
  totalLimitCount: z.coerce.number().int().positive().nullable().optional(),
  singleLimitCount: z.coerce.number().int().positive().nullable().optional(),
  products: z.array(MallSeckillProductSchema).min(1),
});
export class CreateMallSeckillActivityDto extends createZodDto(CreateMallSeckillActivitySchema) {}

export const UpdateMallSeckillActivitySchema = CreateMallSeckillActivitySchema.partial();
export class UpdateMallSeckillActivityDto extends createZodDto(UpdateMallSeckillActivitySchema) {}

// ================= Combination (拼团) =================

export const MallCombinationProductSchema = z.object({
  skuId: z.coerce.number().int(),
  combinationPrice: z.coerce.number().int().min(1),
});

export const MallCombinationQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class MallCombinationQueryDto extends createZodDto(MallCombinationQuerySchema) {}

export const CreateMallCombinationSchema = z.object({
  name: z.string().min(1).max(128),
  spuId: z.coerce.number().int(),
  totalLimitCount: z.coerce.number().int().positive().nullable().optional(),
  singleLimitCount: z.coerce.number().int().positive().nullable().optional(),
  startTime: DateStringSchema('开始时间'),
  endTime: DateStringSchema('结束时间'),
  userSize: z.coerce.number().int().min(2).max(50).optional().default(2),
  limitDuration: z.coerce.number().int().min(1).max(720).optional().default(24),
  virtualGroup: z.boolean().optional().default(false),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  products: z.array(MallCombinationProductSchema).min(1),
});
export class CreateMallCombinationDto extends createZodDto(CreateMallCombinationSchema) {}

export const UpdateMallCombinationSchema = CreateMallCombinationSchema.partial();
export class UpdateMallCombinationDto extends createZodDto(UpdateMallCombinationSchema) {}

export const JoinMallCombinationSchema = z.object({
  activityId: z.coerce.number().int(),
  skuId: z.coerce.number().int(),
  count: z.coerce.number().int().min(1).optional().default(1),
  headId: z.coerce.number().int().optional(),
  orderId: z.coerce.number().int().optional(),
});
export class JoinMallCombinationDto extends createZodDto(JoinMallCombinationSchema) {}

// ================= Bargain (砍价) =================

export const MallBargainQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class MallBargainQueryDto extends createZodDto(MallBargainQuerySchema) {}

export const CreateMallBargainSchema = z.object({
  name: z.string().min(1).max(128),
  startTime: DateStringSchema('开始时间'),
  endTime: DateStringSchema('结束时间'),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  spuId: z.coerce.number().int(),
  skuId: z.coerce.number().int(),
  bargainFirstPrice: z.coerce.number().int().min(1),
  bargainMinPrice: z.coerce.number().int().min(0),
  stock: z.coerce.number().int().min(1),
  helpMaxCount: z.coerce.number().int().min(1).optional().default(10),
  bargainCount: z.coerce.number().int().min(1).optional().default(5),
  totalLimitCount: z.coerce.number().int().min(1).optional().default(1),
  randomMinPrice: z.coerce.number().int().min(1).optional().default(10),
  randomMaxPrice: z.coerce.number().int().min(1).optional().default(100),
});
export class CreateMallBargainDto extends createZodDto(CreateMallBargainSchema) {}

export const UpdateMallBargainSchema = CreateMallBargainSchema.partial();
export class UpdateMallBargainDto extends createZodDto(UpdateMallBargainSchema) {}

export const CreateMallBargainRecordSchema = z.object({
  activityId: z.coerce.number().int(),
});
export class CreateMallBargainRecordDto extends createZodDto(CreateMallBargainRecordSchema) {}

export const HelpMallBargainSchema = z.object({
  recordId: z.coerce.number().int(),
});
export class HelpMallBargainDto extends createZodDto(HelpMallBargainSchema) {}

// ================= Promotion Activity (Reward/Discount/Point) =================

export const MallPromoActivityQuerySchema = PaginationQuerySchema.extend({
  type: z.enum(['REWARD', 'DISCOUNT', 'POINT']).optional(),
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class MallPromoActivityQueryDto extends createZodDto(MallPromoActivityQuerySchema) {}

export const CreateMallPromoActivitySchema = z.object({
  type: z.enum(['REWARD', 'DISCOUNT', 'POINT']),
  name: z.string().min(1).max(128),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  startTime: DateStringSchema('开始时间'),
  endTime: DateStringSchema('结束时间'),
  remark: z.string().max(500).nullable().optional(),
  spuId: z.coerce.number().int().nullable().optional(),
  stock: z.coerce.number().int().min(0).nullable().optional(),
  rules: z.any().default([]),
});
export class CreateMallPromoActivityDto extends createZodDto(CreateMallPromoActivitySchema) {}

export const UpdateMallPromoActivitySchema = CreateMallPromoActivitySchema.partial();
export class UpdateMallPromoActivityDto extends createZodDto(UpdateMallPromoActivitySchema) {}

// ================= DIY 装修 =================

export const MallDiyQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  templateId: z.coerce.number().int().optional(),
});
export class MallDiyQueryDto extends createZodDto(MallDiyQuerySchema) {}

export const CreateMallDiyTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  remark: z.string().max(500).nullable().optional(),
  previewPicUrls: z.array(z.string()).optional(),
  property: z.any().optional(),
});
export class CreateMallDiyTemplateDto extends createZodDto(CreateMallDiyTemplateSchema) {}

export const UpdateMallDiyTemplateSchema = CreateMallDiyTemplateSchema.partial();
export class UpdateMallDiyTemplateDto extends createZodDto(UpdateMallDiyTemplateSchema) {}

export const CreateMallDiyPageSchema = z.object({
  templateId: z.coerce.number().int().nullable().optional(),
  name: z.string().min(1).max(100),
  remark: z.string().max(500).nullable().optional(),
  previewPicUrls: z.array(z.string()).optional(),
  property: z.any().optional(),
});
export class CreateMallDiyPageDto extends createZodDto(CreateMallDiyPageSchema) {}

export const UpdateMallDiyPageSchema = CreateMallDiyPageSchema.partial();
export class UpdateMallDiyPageDto extends createZodDto(UpdateMallDiyPageSchema) {}
