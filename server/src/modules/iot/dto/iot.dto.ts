import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CommonStatus } from '@prisma/client';
import { PaginationQuerySchema } from '../../../shared/dto/pagination.dto';

// ================= Product Category & Product & ThingModel =================

export const IotProductCategoryQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class IotProductCategoryQueryDto extends createZodDto(IotProductCategoryQuerySchema) {}

export const CreateIotProductCategorySchema = z.object({
  name: z.string().min(1).max(100),
  sort: z.coerce.number().int().optional().default(0),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  description: z.string().max(500).nullable().optional(),
});
export class CreateIotProductCategoryDto extends createZodDto(CreateIotProductCategorySchema) {}

export const UpdateIotProductCategorySchema = CreateIotProductCategorySchema.partial();
export class UpdateIotProductCategoryDto extends createZodDto(UpdateIotProductCategorySchema) {}

export const IotProductQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  productKey: z.string().optional(),
  categoryId: z.coerce.number().int().optional(),
  status: z.coerce.number().int().optional(),
});
export class IotProductQueryDto extends createZodDto(IotProductQuerySchema) {}

export const CreateIotProductSchema = z.object({
  name: z.string().min(1).max(128),
  categoryId: z.coerce.number().int(),
  deviceType: z.coerce.number().int().min(0).max(2).optional().default(0),
  netType: z.coerce.number().int().min(0).max(3).optional().default(0),
  protocolType: z.string().max(32).optional().default('MQTT'),
  picUrl: z.string().max(500).nullable().optional(),
  description: z.string().max(500).nullable().optional(),
});
export class CreateIotProductDto extends createZodDto(CreateIotProductSchema) {}

export const UpdateIotProductSchema = CreateIotProductSchema.partial();
export class UpdateIotProductDto extends createZodDto(UpdateIotProductSchema) {}

export const IotProductStatusSchema = z.object({
  status: z.coerce.number().int().min(0).max(1),
});
export class IotProductStatusDto extends createZodDto(IotProductStatusSchema) {}

export const IotThingModelQuerySchema = PaginationQuerySchema.extend({
  productId: z.coerce.number().int(),
  type: z.coerce.number().int().optional(),
});
export class IotThingModelQueryDto extends createZodDto(IotThingModelQuerySchema) {}

export const CreateIotThingModelSchema = z.object({
  productId: z.coerce.number().int(),
  identifier: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  type: z.coerce.number().int().min(1).max(3).optional().default(1),
  dataType: z.string().max(32).optional().default('int'),
  property: z.record(z.string(), z.any()).optional(),
  description: z.string().max(500).nullable().optional(),
});
export class CreateIotThingModelDto extends createZodDto(CreateIotThingModelSchema) {}

export const UpdateIotThingModelSchema = CreateIotThingModelSchema.omit({ productId: true }).partial();
export class UpdateIotThingModelDto extends createZodDto(UpdateIotThingModelSchema) {}

// ================= Device Group & Device =================

export const CreateIotDeviceGroupSchema = z.object({
  name: z.string().min(1).max(100),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  description: z.string().max(500).nullable().optional(),
});
export class CreateIotDeviceGroupDto extends createZodDto(CreateIotDeviceGroupSchema) {}

export const UpdateIotDeviceGroupSchema = CreateIotDeviceGroupSchema.partial();
export class UpdateIotDeviceGroupDto extends createZodDto(UpdateIotDeviceGroupSchema) {}

export const IotDeviceQuerySchema = PaginationQuerySchema.extend({
  deviceName: z.string().optional(),
  productId: z.coerce.number().int().optional(),
  groupId: z.coerce.number().int().optional(),
  state: z.coerce.number().int().optional(),
});
export class IotDeviceQueryDto extends createZodDto(IotDeviceQuerySchema) {}

export const CreateIotDeviceSchema = z.object({
  deviceName: z.string().min(1).max(100),
  nickname: z.string().max(100).nullable().optional(),
  productId: z.coerce.number().int(),
  groupId: z.coerce.number().int().nullable().optional(),
  latitude: z.coerce.number().nullable().optional(),
  longitude: z.coerce.number().nullable().optional(),
});
export class CreateIotDeviceDto extends createZodDto(CreateIotDeviceSchema) {}

export const UpdateIotDeviceSchema = CreateIotDeviceSchema.omit({ productId: true }).partial();
export class UpdateIotDeviceDto extends createZodDto(UpdateIotDeviceSchema) {}

export const IotDeviceStateSchema = z.object({
  state: z.coerce.number().int().min(0).max(2),
});
export class IotDeviceStateDto extends createZodDto(IotDeviceStateSchema) {}

export const IotReportPropertySchema = z.object({
  properties: z.record(z.string(), z.any()),
});
export class IotReportPropertyDto extends createZodDto(IotReportPropertySchema) {}

export const IotSendCommandSchema = z.object({
  method: z.string().min(1).max(100),
  params: z.record(z.string(), z.any()).optional().default({}),
});
export class IotSendCommandDto extends createZodDto(IotSendCommandSchema) {}

// ================= Alert & OTA =================

export const IotAlertConfigQuerySchema = PaginationQuerySchema.extend({
  productId: z.coerce.number().int().optional(),
  status: z.enum(CommonStatus).optional(),
});
export class IotAlertConfigQueryDto extends createZodDto(IotAlertConfigQuerySchema) {}

export const CreateIotAlertConfigSchema = z.object({
  name: z.string().min(1).max(128),
  productId: z.coerce.number().int(),
  identifier: z.string().min(1).max(64),
  operator: z.enum(['>', '>=', '<', '<=', '==', '!=']),
  threshold: z.string().min(1).max(128),
  level: z.coerce.number().int().min(1).max(3).optional().default(2),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateIotAlertConfigDto extends createZodDto(CreateIotAlertConfigSchema) {}

export const UpdateIotAlertConfigSchema = CreateIotAlertConfigSchema.partial();
export class UpdateIotAlertConfigDto extends createZodDto(UpdateIotAlertConfigSchema) {}

export const IotAlertRecordQuerySchema = PaginationQuerySchema.extend({
  deviceId: z.coerce.number().int().optional(),
  processStatus: z.coerce.boolean().optional(),
});
export class IotAlertRecordQueryDto extends createZodDto(IotAlertRecordQuerySchema) {}

export const ProcessIotAlertRecordSchema = z.object({
  processRemark: z.string().max(500).optional().default('已处理'),
});
export class ProcessIotAlertRecordDto extends createZodDto(ProcessIotAlertRecordSchema) {}

export const IotOtaFirmwareQuerySchema = PaginationQuerySchema.extend({
  productId: z.coerce.number().int().optional(),
  name: z.string().optional(),
});
export class IotOtaFirmwareQueryDto extends createZodDto(IotOtaFirmwareQuerySchema) {}

export const CreateIotOtaFirmwareSchema = z.object({
  name: z.string().min(1).max(128),
  productId: z.coerce.number().int(),
  version: z.string().min(1).max(64),
  fileUrl: z.string().min(1).max(500),
  fileSize: z.coerce.number().int().min(0).optional().default(0),
  signMethod: z.string().max(32).optional().default('MD5'),
  signCode: z.string().max(128).nullable().optional(),
  description: z.string().max(500).nullable().optional(),
});
export class CreateIotOtaFirmwareDto extends createZodDto(CreateIotOtaFirmwareSchema) {}

export const IotOtaTaskQuerySchema = PaginationQuerySchema.extend({
  firmwareId: z.coerce.number().int().optional(),
  status: z.coerce.number().int().optional(),
});
export class IotOtaTaskQueryDto extends createZodDto(IotOtaTaskQuerySchema) {}

export const CreateIotOtaTaskSchema = z.object({
  name: z.string().min(1).max(128),
  firmwareId: z.coerce.number().int(),
  deviceScope: z.coerce.number().int().min(1).max(2).optional().default(1),
  deviceIds: z.array(z.coerce.number().int()).optional(),
});
export class CreateIotOtaTaskDto extends createZodDto(CreateIotOtaTaskSchema) {}
