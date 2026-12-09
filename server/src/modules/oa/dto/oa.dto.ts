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

// ================= Announcement & Schedule =================

export const OaAnnouncementQuerySchema = PaginationQuerySchema.extend({
  title: z.string().optional(),
  type: z.coerce.number().int().optional(),
});
export class OaAnnouncementQueryDto extends createZodDto(OaAnnouncementQuerySchema) {}

export const CreateOaAnnouncementSchema = z.object({
  title: z.string().min(1).max(200),
  type: z.coerce.number().int().min(1).max(3).optional().default(1),
  content: z.string().min(1),
  top: z.boolean().optional().default(false),
  status: z.coerce.number().int().min(0).max(1).optional().default(1),
});
export class CreateOaAnnouncementDto extends createZodDto(CreateOaAnnouncementSchema) {}

export const UpdateOaAnnouncementSchema = CreateOaAnnouncementSchema.partial();
export class UpdateOaAnnouncementDto extends createZodDto(UpdateOaAnnouncementSchema) {}

export const CreateOaScheduleSchema = z.object({
  title: z.string().min(1).max(128),
  content: z.string().max(500).nullable().optional(),
  startTime: RequiredDateString('开始时间'),
  endTime: RequiredDateString('结束时间'),
  location: z.string().max(128).nullable().optional(),
  allDay: z.boolean().optional().default(false),
});
export class CreateOaScheduleDto extends createZodDto(CreateOaScheduleSchema) {}

// ================= MeetingRoom & Booking =================

export const CreateOaMeetingRoomSchema = z.object({
  name: z.string().min(1).max(100),
  location: z.string().max(128).nullable().optional(),
  capacity: z.coerce.number().int().min(1).optional().default(10),
  equipment: z.string().max(255).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateOaMeetingRoomDto extends createZodDto(CreateOaMeetingRoomSchema) {}

export const BookOaMeetingRoomSchema = z.object({
  roomId: z.coerce.number().int(),
  subject: z.string().min(1).max(200),
  startTime: RequiredDateString('会议开始时间'),
  endTime: RequiredDateString('会议结束时间'),
  attendees: z.array(z.coerce.number().int()).optional().default([]),
});
export class BookOaMeetingRoomDto extends createZodDto(BookOaMeetingRoomSchema) {}

// ================= Vehicle & Seal & Reimbursement & OfficialDoc =================

export const CreateOaVehicleSchema = z.object({
  plateNumber: z.string().min(1).max(32),
  brand: z.string().min(1).max(64),
  seats: z.coerce.number().int().min(1).optional().default(5),
  mileage: z.coerce.number().int().min(0).optional().default(0),
});
export class CreateOaVehicleDto extends createZodDto(CreateOaVehicleSchema) {}

export const CreateOaVehicleApplySchema = z.object({
  vehicleId: z.coerce.number().int(),
  destination: z.string().min(1).max(255),
  reason: z.string().min(1).max(500),
  startTime: RequiredDateString('用车开始时间'),
  endTime: RequiredDateString('预计归还时间'),
});
export class CreateOaVehicleApplyDto extends createZodDto(CreateOaVehicleApplySchema) {}

export const AuditOaApplySchema = z.object({
  approved: z.boolean(),
});
export class AuditOaApplyDto extends createZodDto(AuditOaApplySchema) {}

export const ReturnOaVehicleSchema = z.object({
  returnMileage: z.coerce.number().int().min(0),
});
export class ReturnOaVehicleDto extends createZodDto(ReturnOaVehicleSchema) {}

export const CreateOaSealSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.coerce.number().int().min(1).max(4).optional().default(1),
  keeper: z.string().max(64).nullable().optional(),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateOaSealDto extends createZodDto(CreateOaSealSchema) {}

export const CreateOaSealApplySchema = z.object({
  sealId: z.coerce.number().int(),
  title: z.string().min(1).max(200),
  count: z.coerce.number().int().min(1).optional().default(1),
  reason: z.string().min(1).max(500),
});
export class CreateOaSealApplyDto extends createZodDto(CreateOaSealApplySchema) {}

export const OaReimbursementDetailSchema = z.object({
  category: z.string().min(1).max(64),
  amount: z.coerce.number().int().min(1),
  remark: z.string().max(255).optional(),
});

export const CreateOaReimbursementSchema = z.object({
  no: z.string().min(1).max(64).optional(),
  type: z.coerce.number().int().min(1).max(2).optional().default(1),
  title: z.string().min(1).max(200),
  details: z.array(OaReimbursementDetailSchema).min(1),
});
export class CreateOaReimbursementDto extends createZodDto(CreateOaReimbursementSchema) {}

export const CreateOaOfficialDocSchema = z.object({
  docNo: z.string().min(1).max(64).optional(),
  direction: z.coerce.number().int().min(1).max(2).optional().default(1),
  title: z.string().min(1).max(200),
  urgency: z.coerce.number().int().min(1).max(3).optional().default(1),
  content: z.string().min(1),
});
export class CreateOaOfficialDocDto extends createZodDto(CreateOaOfficialDocSchema) {}
