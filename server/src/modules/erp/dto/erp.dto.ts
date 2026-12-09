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

// ================= Base Entities =================

export const CreateErpProductCategorySchema = z.object({
  parentId: z.coerce.number().int().optional().default(0),
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(64),
  sort: z.coerce.number().int().optional().default(0),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateErpProductCategoryDto extends createZodDto(CreateErpProductCategorySchema) {}

export const UpdateErpProductCategorySchema = CreateErpProductCategorySchema.partial();
export class UpdateErpProductCategoryDto extends createZodDto(UpdateErpProductCategorySchema) {}

export const CreateErpProductUnitSchema = z.object({
  name: z.string().min(1).max(64),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateErpProductUnitDto extends createZodDto(CreateErpProductUnitSchema) {}

export const UpdateErpProductUnitSchema = CreateErpProductUnitSchema.partial();
export class UpdateErpProductUnitDto extends createZodDto(UpdateErpProductUnitSchema) {}

export const ErpProductQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  barCode: z.string().optional(),
  categoryId: z.coerce.number().int().optional(),
});
export class ErpProductQueryDto extends createZodDto(ErpProductQuerySchema) {}

export const CreateErpProductSchema = z.object({
  name: z.string().min(1).max(128),
  barCode: z.string().min(1).max(64),
  categoryId: z.coerce.number().int(),
  unitId: z.coerce.number().int(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  standard: z.string().max(128).nullable().optional(),
  remark: z.string().max(500).nullable().optional(),
  expiryDay: z.coerce.number().int().nullable().optional(),
  weight: z.coerce.number().nullable().optional(),
  purchasePrice: z.coerce.number().int().min(0).optional().default(0),
  salePrice: z.coerce.number().int().min(0).optional().default(0),
  minPrice: z.coerce.number().int().min(0).optional().default(0),
});
export class CreateErpProductDto extends createZodDto(CreateErpProductSchema) {}

export const UpdateErpProductSchema = CreateErpProductSchema.partial();
export class UpdateErpProductDto extends createZodDto(UpdateErpProductSchema) {}

export const ErpWarehouseQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class ErpWarehouseQueryDto extends createZodDto(ErpWarehouseQuerySchema) {}

export const CreateErpWarehouseSchema = z.object({
  name: z.string().min(1).max(100),
  address: z.string().max(255).nullable().optional(),
  sort: z.coerce.number().int().optional().default(0),
  remark: z.string().max(500).nullable().optional(),
  principal: z.string().max(64).nullable().optional(),
  warehousePrice: z.coerce.number().int().min(0).optional().default(0),
  truckagePrice: z.coerce.number().int().min(0).optional().default(0),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  defaultStatus: z.boolean().optional().default(false),
});
export class CreateErpWarehouseDto extends createZodDto(CreateErpWarehouseSchema) {}

export const UpdateErpWarehouseSchema = CreateErpWarehouseSchema.partial();
export class UpdateErpWarehouseDto extends createZodDto(UpdateErpWarehouseSchema) {}

export const ErpPartnerQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  mobile: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class ErpPartnerQueryDto extends createZodDto(ErpPartnerQuerySchema) {}

export const CreateErpPartnerSchema = z.object({
  name: z.string().min(1).max(128),
  contact: z.string().max(64).nullable().optional(),
  mobile: z.string().max(32).nullable().optional(),
  telephone: z.string().max(32).nullable().optional(),
  email: z.string().max(128).nullable().optional(),
  fax: z.string().max(64).nullable().optional(),
  remark: z.string().max(500).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  sort: z.coerce.number().int().optional().default(0),
  taxNo: z.string().max(64).nullable().optional(),
  taxPercent: z.coerce.number().nullable().optional(),
  bankName: z.string().max(64).nullable().optional(),
  bankAccount: z.string().max(64).nullable().optional(),
  bankAddress: z.string().max(255).nullable().optional(),
});
export class CreateErpPartnerDto extends createZodDto(CreateErpPartnerSchema) {}

export const UpdateErpPartnerDtoSchema = CreateErpPartnerSchema.partial();
export class UpdateErpPartnerDto extends createZodDto(UpdateErpPartnerDtoSchema) {}

export const ErpAccountQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class ErpAccountQueryDto extends createZodDto(ErpAccountQuerySchema) {}

export const CreateErpAccountSchema = z.object({
  name: z.string().min(1).max(100),
  no: z.string().max(64).nullable().optional(),
  remark: z.string().max(500).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  sort: z.coerce.number().int().optional().default(0),
  defaultStatus: z.boolean().optional().default(false),
});
export class CreateErpAccountDto extends createZodDto(CreateErpAccountSchema) {}

export const UpdateErpAccountSchema = CreateErpAccountSchema.partial();
export class UpdateErpAccountDto extends createZodDto(UpdateErpAccountSchema) {}

// ================= Stock & Trade & Finance =================

export const ErpStockQuerySchema = PaginationQuerySchema.extend({
  productId: z.coerce.number().int().optional(),
  warehouseId: z.coerce.number().int().optional(),
});
export class ErpStockQueryDto extends createZodDto(ErpStockQuerySchema) {}

export const ErpStockRecordQuerySchema = PaginationQuerySchema.extend({
  productId: z.coerce.number().int().optional(),
  warehouseId: z.coerce.number().int().optional(),
  bizType: z.string().optional(),
});
export class ErpStockRecordQueryDto extends createZodDto(ErpStockRecordQuerySchema) {}

export const ERP_TRADE_ORDER_TYPES = [
  'PURCHASE_ORDER',
  'PURCHASE_IN',
  'PURCHASE_RETURN',
  'SALE_ORDER',
  'SALE_OUT',
  'SALE_RETURN',
  'STOCK_IN',
  'STOCK_OUT',
  'STOCK_MOVE',
  'STOCK_CHECK',
] as const;

export const ErpTradeOrderItemSchema = z.object({
  productId: z.coerce.number().int(),
  warehouseId: z.coerce.number().int(),
  toWarehouseId: z.coerce.number().int().optional(),
  count: z.coerce.number().int(),
  productPrice: z.coerce.number().int().min(0).optional().default(0),
  totalPrice: z.coerce.number().int().min(0).optional(),
  remark: z.string().max(255).optional(),
});

export const ErpTradeOrderQuerySchema = PaginationQuerySchema.extend({
  no: z.string().optional(),
  type: z.enum(ERP_TRADE_ORDER_TYPES).optional(),
  status: z.coerce.number().int().optional(),
  partnerId: z.coerce.number().int().optional(),
});
export class ErpTradeOrderQueryDto extends createZodDto(ErpTradeOrderQuerySchema) {}

export const CreateErpTradeOrderSchema = z.object({
  no: z.string().min(1).max(64).optional(),
  type: z.enum(ERP_TRADE_ORDER_TYPES),
  partnerId: z.coerce.number().int().nullable().optional(),
  accountId: z.coerce.number().int().nullable().optional(),
  orderTime: RequiredDateString('单据日期'),
  otherPrice: z.coerce.number().int().min(0).optional().default(0),
  items: z.array(ErpTradeOrderItemSchema).min(1),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateErpTradeOrderDto extends createZodDto(CreateErpTradeOrderSchema) {}

export const UpdateErpTradeOrderSchema = CreateErpTradeOrderSchema.partial();
export class UpdateErpTradeOrderDto extends createZodDto(UpdateErpTradeOrderSchema) {}

export const ErpUpdateOrderStatusSchema = z.object({
  status: z.coerce.number().int().refine((v) => v === 10 || v === 20, {
    message: '状态仅支持 10(未审核) 或 20(已审核)',
  }),
});
export class ErpUpdateOrderStatusDto extends createZodDto(ErpUpdateOrderStatusSchema) {}

export const ErpFinanceOrderQuerySchema = PaginationQuerySchema.extend({
  no: z.string().optional(),
  type: z.enum(['RECEIPT', 'PAYMENT']).optional(),
  status: z.coerce.number().int().optional(),
  partnerId: z.coerce.number().int().optional(),
});
export class ErpFinanceOrderQueryDto extends createZodDto(ErpFinanceOrderQuerySchema) {}

export const ErpFinanceItemSchema = z.object({
  bizId: z.coerce.number().int().optional(),
  bizNo: z.string().optional(),
  price: z.coerce.number().int().min(1),
  remark: z.string().max(255).optional(),
});

export const CreateErpFinanceOrderSchema = z.object({
  no: z.string().min(1).max(64).optional(),
  type: z.enum(['RECEIPT', 'PAYMENT']),
  partnerId: z.coerce.number().int(),
  accountId: z.coerce.number().int(),
  financeTime: RequiredDateString('单据日期'),
  items: z.array(ErpFinanceItemSchema).min(1),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateErpFinanceOrderDto extends createZodDto(CreateErpFinanceOrderSchema) {}

export const UpdateErpFinanceOrderSchema = CreateErpFinanceOrderSchema.partial();
export class UpdateErpFinanceOrderDto extends createZodDto(UpdateErpFinanceOrderSchema) {}
