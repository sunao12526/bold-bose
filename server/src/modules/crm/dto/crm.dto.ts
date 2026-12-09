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

const RequiredDateString = (label: string) =>
  z
    .string({ error: `${label}不能为空` })
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: `${label}格式不正确`,
    });

// ================= Clue =================

export const CrmClueQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  mobile: z.string().optional(),
  transformStatus: z.coerce.boolean().optional(),
});
export class CrmClueQueryDto extends createZodDto(CrmClueQuerySchema) {}

export const CreateCrmClueSchema = z.object({
  name: z.string({ error: '线索名称不能为空' }).min(1).max(128),
  ownerUserId: z.coerce.number().int().optional(),
  contactNextTime: OptionalDateString('下次联系时间'),
  mobile: z.string().max(32).nullable().optional(),
  telephone: z.string().max(32).nullable().optional(),
  qq: z.string().max(32).nullable().optional(),
  wechat: z.string().max(64).nullable().optional(),
  email: z.string().max(128).nullable().optional(),
  areaId: z.coerce.number().int().nullable().optional(),
  detailAddress: z.string().max(255).nullable().optional(),
  industryId: z.coerce.number().int().nullable().optional(),
  level: z.coerce.number().int().nullable().optional(),
  source: z.coerce.number().int().nullable().optional(),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateCrmClueDto extends createZodDto(CreateCrmClueSchema) {}

export const UpdateCrmClueDtoSchema = CreateCrmClueSchema.partial();
export class UpdateCrmClueDto extends createZodDto(UpdateCrmClueDtoSchema) {}

// ================= Customer =================

export const CrmCustomerQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  mobile: z.string().optional(),
  pool: z.coerce.boolean().optional(),
  dealStatus: z.coerce.boolean().optional(),
});
export class CrmCustomerQueryDto extends createZodDto(CrmCustomerQuerySchema) {}

export const CreateCrmCustomerSchema = z.object({
  name: z.string({ error: '客户名称不能为空' }).min(1).max(128),
  ownerUserId: z.coerce.number().int().nullable().optional(),
  contactNextTime: OptionalDateString('下次联系时间'),
  mobile: z.string().max(32).nullable().optional(),
  telephone: z.string().max(32).nullable().optional(),
  website: z.string().max(255).nullable().optional(),
  qq: z.string().max(32).nullable().optional(),
  wechat: z.string().max(64).nullable().optional(),
  email: z.string().max(128).nullable().optional(),
  areaId: z.coerce.number().int().nullable().optional(),
  detailAddress: z.string().max(255).nullable().optional(),
  industryId: z.coerce.number().int().nullable().optional(),
  level: z.coerce.number().int().nullable().optional(),
  source: z.coerce.number().int().nullable().optional(),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateCrmCustomerDto extends createZodDto(CreateCrmCustomerSchema) {}

export const UpdateCrmCustomerSchema = CreateCrmCustomerSchema.partial();
export class UpdateCrmCustomerDto extends createZodDto(UpdateCrmCustomerSchema) {}

export const CrmCustomerPoolIdsSchema = z.object({
  ids: z.array(z.coerce.number().int()).min(1),
});
export class CrmCustomerPoolIdsDto extends createZodDto(CrmCustomerPoolIdsSchema) {}

// ================= Contact =================

export const CrmContactQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  customerId: z.coerce.number().int().optional(),
  mobile: z.string().optional(),
});
export class CrmContactQueryDto extends createZodDto(CrmContactQuerySchema) {}

export const CreateCrmContactSchema = z.object({
  name: z.string({ error: '联系人姓名不能为空' }).min(1).max(100),
  customerId: z.coerce.number().int().nullable().optional(),
  ownerUserId: z.coerce.number().int().optional(),
  contactNextTime: OptionalDateString('下次联系时间'),
  mobile: z.string().max(32).nullable().optional(),
  telephone: z.string().max(32).nullable().optional(),
  email: z.string().max(128).nullable().optional(),
  qq: z.string().max(32).nullable().optional(),
  wechat: z.string().max(64).nullable().optional(),
  areaId: z.coerce.number().int().nullable().optional(),
  detailAddress: z.string().max(255).nullable().optional(),
  sex: z.coerce.number().int().nullable().optional(),
  master: z.boolean().optional().default(false),
  post: z.string().max(64).nullable().optional(),
  parentId: z.coerce.number().int().nullable().optional(),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateCrmContactDto extends createZodDto(CreateCrmContactSchema) {}

export const UpdateCrmContactSchema = CreateCrmContactSchema.partial();
export class UpdateCrmContactDto extends createZodDto(UpdateCrmContactSchema) {}

// ================= Product & Category =================

export const CreateCrmProductCategorySchema = z.object({
  name: z.string().min(1).max(100),
  parentId: z.coerce.number().int().optional().default(0),
});
export class CreateCrmProductCategoryDto extends createZodDto(CreateCrmProductCategorySchema) {}

export const UpdateCrmProductCategorySchema = CreateCrmProductCategorySchema.partial();
export class UpdateCrmProductCategoryDto extends createZodDto(UpdateCrmProductCategorySchema) {}

export const CrmProductQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  no: z.string().optional(),
  status: z.coerce.number().int().optional(),
});
export class CrmProductQueryDto extends createZodDto(CrmProductQuerySchema) {}

export const CreateCrmProductSchema = z.object({
  name: z.string().min(1).max(128),
  no: z.string().min(1).max(64),
  unit: z.coerce.number().int().optional().default(1),
  price: z.coerce.number().int().min(0).default(0),
  status: z.coerce.number().int().min(0).max(1).optional().default(1),
  categoryId: z.coerce.number().int(),
  description: z.string().nullable().optional(),
});
export class CreateCrmProductDto extends createZodDto(CreateCrmProductSchema) {}

export const UpdateCrmProductSchema = CreateCrmProductSchema.partial();
export class UpdateCrmProductDto extends createZodDto(UpdateCrmProductSchema) {}

// ================= Business / Contract / Receivable =================

export const CrmBusinessQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  customerId: z.coerce.number().int().optional(),
  endStatus: z.coerce.number().int().optional(),
});
export class CrmBusinessQueryDto extends createZodDto(CrmBusinessQuerySchema) {}

export const CreateCrmBusinessSchema = z.object({
  name: z.string().min(1).max(128),
  customerId: z.coerce.number().int(),
  statusTypeId: z.coerce.number().int().nullable().optional(),
  statusId: z.coerce.number().int().nullable().optional(),
  contactNextTime: OptionalDateString('下次联系时间'),
  dealTime: OptionalDateString('预计成交时间'),
  totalProductPrice: z.coerce.number().int().min(0).optional().default(0),
  discountPercent: z.coerce.number().int().min(0).max(100).optional().default(0),
  totalPrice: z.coerce.number().int().min(0).optional().default(0),
  products: z.any().optional(),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateCrmBusinessDto extends createZodDto(CreateCrmBusinessSchema) {}

export const UpdateCrmBusinessSchema = CreateCrmBusinessSchema.partial();
export class UpdateCrmBusinessDto extends createZodDto(UpdateCrmBusinessSchema) {}

export const UpdateCrmBusinessStatusSchema = z.object({
  statusId: z.coerce.number().int().optional(),
  endStatus: z.coerce.number().int().min(1).max(3).optional(),
  endRemark: z.string().max(500).optional(),
});
export class UpdateCrmBusinessStatusDto extends createZodDto(UpdateCrmBusinessStatusSchema) {}

export const CrmContractQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  no: z.string().optional(),
  customerId: z.coerce.number().int().optional(),
  auditStatus: z.coerce.number().int().optional(),
});
export class CrmContractQueryDto extends createZodDto(CrmContractQuerySchema) {}

export const CreateCrmContractSchema = z.object({
  name: z.string().min(1).max(128),
  no: z.string().min(1).max(64).optional(),
  customerId: z.coerce.number().int(),
  businessId: z.coerce.number().int().nullable().optional(),
  orderDate: RequiredDateString('下单日期'),
  startTime: OptionalDateString('开始时间'),
  endTime: OptionalDateString('结束时间'),
  totalProductPrice: z.coerce.number().int().min(0).optional().default(0),
  discountPercent: z.coerce.number().int().min(0).max(100).optional().default(0),
  totalPrice: z.coerce.number().int().min(0).optional().default(0),
  contactId: z.coerce.number().int().nullable().optional(),
  signUserId: z.coerce.number().int().nullable().optional(),
  products: z.any().optional(),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateCrmContractDto extends createZodDto(CreateCrmContractSchema) {}

export const UpdateCrmContractSchema = CreateCrmContractSchema.partial();
export class UpdateCrmContractDto extends createZodDto(UpdateCrmContractSchema) {}

export const CrmAuditSchema = z.object({
  approved: z.boolean(),
});
export class CrmAuditDto extends createZodDto(CrmAuditSchema) {}

export const CrmReceivablePlanQuerySchema = PaginationQuerySchema.extend({
  customerId: z.coerce.number().int().optional(),
  contractId: z.coerce.number().int().optional(),
});
export class CrmReceivablePlanQueryDto extends createZodDto(CrmReceivablePlanQuerySchema) {}

export const CreateCrmReceivablePlanSchema = z.object({
  period: z.coerce.number().int().min(1).optional().default(1),
  price: z.coerce.number().int().min(1),
  returnTime: RequiredDateString('计划回款时间'),
  returnType: z.coerce.number().int().optional().default(1),
  remindDays: z.coerce.number().int().min(0).optional().default(0),
  customerId: z.coerce.number().int(),
  contractId: z.coerce.number().int(),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateCrmReceivablePlanDto extends createZodDto(CreateCrmReceivablePlanSchema) {}

export const UpdateCrmReceivablePlanSchema = CreateCrmReceivablePlanSchema.partial();
export class UpdateCrmReceivablePlanDto extends createZodDto(UpdateCrmReceivablePlanSchema) {}

export const CrmReceivableQuerySchema = PaginationQuerySchema.extend({
  no: z.string().optional(),
  customerId: z.coerce.number().int().optional(),
  contractId: z.coerce.number().int().optional(),
  auditStatus: z.coerce.number().int().optional(),
});
export class CrmReceivableQueryDto extends createZodDto(CrmReceivableQuerySchema) {}

export const CreateCrmReceivableSchema = z.object({
  no: z.string().min(1).max(64).optional(),
  planId: z.coerce.number().int().nullable().optional(),
  customerId: z.coerce.number().int(),
  contractId: z.coerce.number().int(),
  returnTime: RequiredDateString('回款日期'),
  returnType: z.coerce.number().int().optional().default(1),
  price: z.coerce.number().int().min(1),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateCrmReceivableDto extends createZodDto(CreateCrmReceivableSchema) {}

export const UpdateCrmReceivableSchema = CreateCrmReceivableSchema.partial();
export class UpdateCrmReceivableDto extends createZodDto(UpdateCrmReceivableSchema) {}

// ================= Follow Up Record =================

export const CrmFollowUpQuerySchema = PaginationQuerySchema.extend({
  bizType: z.coerce.number().int(),
  bizId: z.coerce.number().int(),
});
export class CrmFollowUpQueryDto extends createZodDto(CrmFollowUpQuerySchema) {}

export const CreateCrmFollowUpSchema = z.object({
  bizType: z.coerce.number().int().min(1).max(5),
  bizId: z.coerce.number().int(),
  type: z.coerce.number().int().optional().default(1),
  content: z.string().min(1),
  nextTime: OptionalDateString('下次联系时间'),
  picUrls: z.array(z.string()).optional(),
  fileUrls: z.array(z.string()).optional(),
  businessIds: z.array(z.coerce.number().int()).optional(),
  contactIds: z.array(z.coerce.number().int()).optional(),
});
export class CreateCrmFollowUpDto extends createZodDto(CreateCrmFollowUpSchema) {}
