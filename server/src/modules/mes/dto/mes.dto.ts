import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

const OptionalDateString = (label: string) =>
  z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: `${label}格式不正确`,
    })
    .nullable()
    .optional();

// ================= Workshop / Workstation / Item / BOM / Machinery =================

export const CreateMesWorkshopSchema = z.object({
  code: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  area: z.coerce.number().optional(),
  chargeBy: z.string().max(64).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesWorkshopDto extends createZodDto(CreateMesWorkshopSchema) {}

export const UpdateMesWorkshopSchema = CreateMesWorkshopSchema.partial();
export class UpdateMesWorkshopDto extends createZodDto(UpdateMesWorkshopSchema) {}

export const CreateMesWorkstationSchema = z.object({
  code: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  workshopId: z.coerce.number().int(),
  process: z.string().max(100).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesWorkstationDto extends createZodDto(CreateMesWorkstationSchema) {}

export const UpdateMesWorkstationSchema = CreateMesWorkstationSchema.partial();
export class UpdateMesWorkstationDto extends createZodDto(UpdateMesWorkstationSchema) {}

export const MesItemQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  code: z.string().optional(),
  itemOrProd: z.enum(['ITEM', 'PRODUCT']).optional(),
});
export class MesItemQueryDto extends createZodDto(MesItemQuerySchema) {}

export const CreateMesItemSchema = z.object({
  code: z.string().min(1).max(64),
  name: z.string().min(1).max(128),
  spec: z.string().max(128).nullable().optional(),
  unit: z.string().max(32).optional().default('件'),
  itemOrProd: z.enum(['ITEM', 'PRODUCT']).optional().default('ITEM'),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesItemDto extends createZodDto(CreateMesItemSchema) {}

export const UpdateMesItemSchema = CreateMesItemSchema.partial();
export class UpdateMesItemDto extends createZodDto(UpdateMesItemSchema) {}

export const CreateMesBomSchema = z.object({
  productItemId: z.coerce.number().int(),
  materialItemId: z.coerce.number().int(),
  quantity: z.coerce.number().positive(),
  unit: z.string().max(32).optional().default('件'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesBomDto extends createZodDto(CreateMesBomSchema) {}

export const CreateMesMachinerySchema = z.object({
  code: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  brand: z.string().max(64).nullable().optional(),
  spec: z.string().max(128).nullable().optional(),
  workshopId: z.coerce.number().int().nullable().optional(),
  status: z.coerce.number().int().min(1).max(3).optional().default(1),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesMachineryDto extends createZodDto(CreateMesMachinerySchema) {}

export const UpdateMesMachinerySchema = CreateMesMachinerySchema.partial();
export class UpdateMesMachineryDto extends createZodDto(UpdateMesMachinerySchema) {}

// ================= WorkOrder / Feedback / QC / Andon / Repair =================

export const MesWorkOrderQuerySchema = PaginationQuerySchema.extend({
  code: z.string().optional(),
  name: z.string().optional(),
  status: z.coerce.number().int().optional(),
});
export class MesWorkOrderQueryDto extends createZodDto(MesWorkOrderQuerySchema) {}

export const CreateMesWorkOrderSchema = z.object({
  code: z.string().min(1).max(64).optional(),
  name: z.string().min(1).max(128),
  productItemId: z.coerce.number().int(),
  workshopId: z.coerce.number().int().nullable().optional(),
  quantity: z.coerce.number().int().min(1),
  requestDate: OptionalDateString('需求日期'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesWorkOrderDto extends createZodDto(CreateMesWorkOrderSchema) {}

export const CreateMesFeedbackSchema = z.object({
  workOrderId: z.coerce.number().int(),
  workstationId: z.coerce.number().int().nullable().optional(),
  quantity: z.coerce.number().int().min(1),
  qualifiedQty: z.coerce.number().int().min(0),
  defectQty: z.coerce.number().int().min(0).optional().default(0),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesFeedbackDto extends createZodDto(CreateMesFeedbackSchema) {}

export const MesQcQuerySchema = PaginationQuerySchema.extend({
  qcType: z.enum(['IQC', 'IPQC', 'OQC']).optional(),
  workOrderId: z.coerce.number().int().optional(),
});
export class MesQcQueryDto extends createZodDto(MesQcQuerySchema) {}

export const CreateMesQcSchema = z.object({
  code: z.string().min(1).max(64).optional(),
  qcType: z.enum(['IQC', 'IPQC', 'OQC']),
  workOrderId: z.coerce.number().int().nullable().optional(),
  itemId: z.coerce.number().int(),
  checkQty: z.coerce.number().int().min(1),
  qualifiedQty: z.coerce.number().int().min(0),
  defectQty: z.coerce.number().int().min(0).optional().default(0),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateMesQcDto extends createZodDto(CreateMesQcSchema) {}

export const CreateMesAndonSchema = z.object({
  workstationId: z.coerce.number().int(),
  workOrderId: z.coerce.number().int().nullable().optional(),
  reason: z.string().min(1).max(255),
  level: z.coerce.number().int().min(1).max(3).optional().default(2),
});
export class CreateMesAndonDto extends createZodDto(CreateMesAndonSchema) {}

export const HandleMesAndonSchema = z.object({
  handleRemark: z.string().max(500).optional().default('已现场处理'),
});
export class HandleMesAndonDto extends createZodDto(HandleMesAndonSchema) {}

export const CreateMesRepairSchema = z.object({
  code: z.string().min(1).max(64).optional(),
  machineryId: z.coerce.number().int(),
  faultDesc: z.string().min(1),
});
export class CreateMesRepairDto extends createZodDto(CreateMesRepairSchema) {}

export const FinishMesRepairSchema = z.object({
  result: z.string().max(500).optional().default('已修复并恢复运行'),
});
export class FinishMesRepairDto extends createZodDto(FinishMesRepairSchema) {}
