import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

// ================= Warehouse & Merchant & Category & Item =================

export const WmsWarehouseQuerySchema = PaginationQuerySchema.extend({
  warehouseName: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class WmsWarehouseQueryDto extends createZodDto(WmsWarehouseQuerySchema) {}

export const CreateWmsWarehouseSchema = z.object({
  warehouseCode: z.string().min(1).max(64),
  warehouseName: z.string().min(1).max(100),
  remark: z.string().max(500).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateWmsWarehouseDto extends createZodDto(CreateWmsWarehouseSchema) {}

export const UpdateWmsWarehouseSchema = CreateWmsWarehouseSchema.partial();
export class UpdateWmsWarehouseDto extends createZodDto(UpdateWmsWarehouseSchema) {}

export const WmsMerchantQuerySchema = PaginationQuerySchema.extend({
  merchantName: z.string().optional(),
  merchantType: z.coerce.number().int().optional(),
});
export class WmsMerchantQueryDto extends createZodDto(WmsMerchantQuerySchema) {}

export const CreateWmsMerchantSchema = z.object({
  merchantCode: z.string().min(1).max(64),
  merchantName: z.string().min(1).max(128),
  merchantType: z.coerce.number().int().min(1).max(3).optional().default(1),
  contactName: z.string().max(64).nullable().optional(),
  mobile: z.string().max(32).nullable().optional(),
  address: z.string().max(255).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateWmsMerchantDto extends createZodDto(CreateWmsMerchantSchema) {}

export const UpdateWmsMerchantSchema = CreateWmsMerchantSchema.partial();
export class UpdateWmsMerchantDto extends createZodDto(UpdateWmsMerchantSchema) {}

export const CreateWmsItemCategorySchema = z.object({
  parentId: z.coerce.number().int().optional().default(0),
  name: z.string().min(1).max(100),
  sort: z.coerce.number().int().optional().default(0),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateWmsItemCategoryDto extends createZodDto(CreateWmsItemCategorySchema) {}

export const UpdateWmsItemCategorySchema = CreateWmsItemCategorySchema.partial();
export class UpdateWmsItemCategoryDto extends createZodDto(UpdateWmsItemCategorySchema) {}

export const WmsItemQuerySchema = PaginationQuerySchema.extend({
  itemName: z.string().optional(),
  itemCode: z.string().optional(),
  categoryId: z.coerce.number().int().optional(),
});
export class WmsItemQueryDto extends createZodDto(WmsItemQuerySchema) {}

export const CreateWmsItemSchema = z.object({
  itemCode: z.string().min(1).max(64),
  itemName: z.string().min(1).max(128),
  categoryId: z.coerce.number().int().nullable().optional(),
  unit: z.string().max(32).optional().default('件'),
  skuCode: z.string().max(64).nullable().optional(),
  spec: z.string().max(128).nullable().optional(),
  remark: z.string().max(500).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateWmsItemDto extends createZodDto(CreateWmsItemSchema) {}

export const UpdateWmsItemSchema = CreateWmsItemSchema.partial();
export class UpdateWmsItemDto extends createZodDto(UpdateWmsItemSchema) {}

// ================= Inventory & Order =================

export const WmsInventoryQuerySchema = PaginationQuerySchema.extend({
  warehouseId: z.coerce.number().int().optional(),
  itemId: z.coerce.number().int().optional(),
});
export class WmsInventoryQueryDto extends createZodDto(WmsInventoryQuerySchema) {}

export const WmsOrderDetailItemSchema = z.object({
  itemId: z.coerce.number().int(),
  skuCode: z.string().max(64).optional().default(''),
  quantity: z.coerce.number().int().min(0),
  targetQuantity: z.coerce.number().int().min(0).optional(),
  amount: z.coerce.number().int().min(0).optional().default(0),
  remark: z.string().max(255).optional(),
});

export const WmsOrderQuerySchema = PaginationQuerySchema.extend({
  orderNo: z.string().optional(),
  orderType: z.enum(['RECEIPT', 'SHIPMENT', 'MOVEMENT', 'CHECK']).optional(),
  status: z.coerce.number().int().optional(),
  warehouseId: z.coerce.number().int().optional(),
});
export class WmsOrderQueryDto extends createZodDto(WmsOrderQuerySchema) {}

export const CreateWmsOrderSchema = z.object({
  orderNo: z.string().min(1).max(64).optional(),
  orderType: z.enum(['RECEIPT', 'SHIPMENT', 'MOVEMENT', 'CHECK']),
  bizType: z.coerce.number().int().optional().default(1),
  merchantId: z.coerce.number().int().nullable().optional(),
  warehouseId: z.coerce.number().int(),
  toWarehouseId: z.coerce.number().int().nullable().optional(),
  details: z.array(WmsOrderDetailItemSchema).min(1),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateWmsOrderDto extends createZodDto(CreateWmsOrderSchema) {}
