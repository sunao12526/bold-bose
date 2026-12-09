import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

const RequiredDateString = (label: string) =>
  z
    .string({ error: `${label}不能为空` })
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: `${label}格式不正确`,
    });

// ================= AccountSet / Currency / Subject / VoucherWord =================

export const CreateFmsAccountSetSchema = z.object({
  name: z.string().min(1).max(100),
  companyName: z.string().min(1).max(128),
  startPeriod: z.string().regex(/^\d{4}-\d{2}$/, '会计期间格式应为 YYYY-MM'),
  baseCurrency: z.string().max(16).optional().default('CNY'),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateFmsAccountSetDto extends createZodDto(CreateFmsAccountSetSchema) {}

export const CreateFmsCurrencySchema = z.object({
  accountSetId: z.coerce.number().int(),
  code: z.string().min(1).max(16),
  name: z.string().min(1).max(64),
  exchangeRate: z.coerce.number().positive().optional().default(1),
  isBase: z.boolean().optional().default(false),
});
export class CreateFmsCurrencyDto extends createZodDto(CreateFmsCurrencySchema) {}

export const CreateFmsSubjectSchema = z.object({
  accountSetId: z.coerce.number().int(),
  code: z.string().min(1).max(32),
  name: z.string().min(1).max(100),
  category: z.coerce.number().int().min(1).max(5).default(1),
  balanceDir: z.coerce.number().int().refine((v) => v === 1 || v === -1).default(1),
  initialBalance: z.coerce.number().int().optional().default(0),
  parentId: z.coerce.number().int().optional().default(0),
});
export class CreateFmsSubjectDto extends createZodDto(CreateFmsSubjectSchema) {}

export const UpdateFmsSubjectSchema = CreateFmsSubjectSchema.omit({ accountSetId: true }).partial();
export class UpdateFmsSubjectDto extends createZodDto(UpdateFmsSubjectSchema) {}

export const CreateFmsVoucherWordSchema = z.object({
  accountSetId: z.coerce.number().int(),
  word: z.string().min(1).max(16),
  title: z.string().min(1).max(64),
  isDefault: z.boolean().optional().default(false),
});
export class CreateFmsVoucherWordDto extends createZodDto(CreateFmsVoucherWordSchema) {}

// ================= Voucher & Closing =================

export const FmsVoucherEntryItemSchema = z.object({
  digest: z.string().min(1).max(255),
  subjectId: z.coerce.number().int(),
  debit: z.coerce.number().int().min(0).default(0),
  credit: z.coerce.number().int().min(0).default(0),
  currency: z.string().max(16).optional().default('CNY'),
});

export const FmsVoucherQuerySchema = PaginationQuerySchema.extend({
  accountSetId: z.coerce.number().int(),
  period: z.string().optional(),
  status: z.coerce.number().int().optional(),
});
export class FmsVoucherQueryDto extends createZodDto(FmsVoucherQuerySchema) {}

export const CreateFmsVoucherSchema = z.object({
  accountSetId: z.coerce.number().int(),
  period: z.string().regex(/^\d{4}-\d{2}$/, '会计期间格式应为 YYYY-MM'),
  voucherWord: z.string().max(16).optional().default('记'),
  voucherDate: RequiredDateString('凭证日期'),
  attachments: z.coerce.number().int().min(0).optional().default(0),
  entries: z.array(FmsVoucherEntryItemSchema).min(2, '记账凭证至少包含两条分录'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateFmsVoucherDto extends createZodDto(CreateFmsVoucherSchema) {}

export const FmsClosePeriodSchema = z.object({
  accountSetId: z.coerce.number().int(),
  period: z.string().regex(/^\d{4}-\d{2}$/, '会计期间格式应为 YYYY-MM'),
});
export class FmsClosePeriodDto extends createZodDto(FmsClosePeriodSchema) {}
