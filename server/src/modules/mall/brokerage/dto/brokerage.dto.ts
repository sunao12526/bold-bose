import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { PaginationQuerySchema } from '../../../../shared/dto/pagination.dto';

export const MallBrokerageUserQuerySchema = PaginationQuerySchema.extend({
  userId: z.coerce.number().int().optional(),
  bindUserId: z.coerce.number().int().optional(),
  brokerageEnabled: z.coerce.boolean().optional(),
});
export class MallBrokerageUserQueryDto extends createZodDto(MallBrokerageUserQuerySchema) {}

export const UpdateMallBrokerageEnabledSchema = z.object({
  userId: z.coerce.number().int(),
  enabled: z.boolean(),
});
export class UpdateMallBrokerageEnabledDto extends createZodDto(UpdateMallBrokerageEnabledSchema) {}

export const UpdateMallBrokerageBindSchema = z.object({
  userId: z.coerce.number().int(),
  bindUserId: z.coerce.number().int().nullable(),
});
export class UpdateMallBrokerageBindDto extends createZodDto(UpdateMallBrokerageBindSchema) {}

export const BindMallBrokerageUserSchema = z.object({
  bindUserId: z.coerce.number().int({ error: '推广人用户 ID 不能为空' }),
});
export class BindMallBrokerageUserDto extends createZodDto(BindMallBrokerageUserSchema) {}

export const MallBrokerageRecordQuerySchema = PaginationQuerySchema.extend({
  userId: z.coerce.number().int().optional(),
  bizType: z.coerce.number().int().optional(),
  status: z.coerce.number().int().optional(),
});
export class MallBrokerageRecordQueryDto extends createZodDto(MallBrokerageRecordQuerySchema) {}

export const MallBrokerageWithdrawQuerySchema = PaginationQuerySchema.extend({
  userId: z.coerce.number().int().optional(),
  type: z.coerce.number().int().optional(),
  status: z.coerce.number().int().optional(),
});
export class MallBrokerageWithdrawQueryDto extends createZodDto(MallBrokerageWithdrawQuerySchema) {}

export const CreateMallBrokerageWithdrawSchema = z.object({
  price: z.coerce.number().int().min(100, '最低提现金额为 1 元（100分）'),
  type: z.coerce.number().int().min(1).max(4).optional().default(1),
  name: z.string().max(64).nullable().optional(),
  accountNo: z.string().max(64).nullable().optional(),
  bankName: z.string().max(64).nullable().optional(),
});
export class CreateMallBrokerageWithdrawDto extends createZodDto(CreateMallBrokerageWithdrawSchema) {}

export const AuditMallBrokerageWithdrawSchema = z.object({
  approved: z.boolean(),
  auditReason: z.string().max(255).optional(),
});
export class AuditMallBrokerageWithdrawDto extends createZodDto(AuditMallBrokerageWithdrawSchema) {}
