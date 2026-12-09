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

const OptionalDateString = (label: string) =>
  z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: `${label}格式不正确`,
    })
    .nullable()
    .optional();

// ================= Employee & Contract =================

export const HrmEmployeeQuerySchema = PaginationQuerySchema.extend({
  name: z.string().optional(),
  jobNumber: z.string().optional(),
  deptId: z.coerce.number().int().optional(),
  workStatus: z.coerce.number().int().optional(),
});
export class HrmEmployeeQueryDto extends createZodDto(HrmEmployeeQuerySchema) {}

export const CreateHrmEmployeeSchema = z.object({
  jobNumber: z.string().min(1).max(64),
  name: z.string().min(1).max(64),
  mobile: z.string().min(1).max(32),
  email: z.string().max(128).nullable().optional(),
  deptId: z.coerce.number().int().nullable().optional(),
  post: z.string().max(64).nullable().optional(),
  workStatus: z.coerce.number().int().min(1).max(3).optional().default(2),
  entryDate: RequiredDateString('入职日期'),
  baseSalary: z.coerce.number().int().min(0).optional().default(0),
  schemeId: z.coerce.number().int().nullable().optional(),
  userId: z.coerce.number().int().nullable().optional(),
});
export class CreateHrmEmployeeDto extends createZodDto(CreateHrmEmployeeSchema) {}

export const UpdateHrmEmployeeSchema = CreateHrmEmployeeSchema.partial();
export class UpdateHrmEmployeeDto extends createZodDto(UpdateHrmEmployeeSchema) {}

export const QuitHrmEmployeeSchema = z.object({
  quitDate: RequiredDateString('离职日期'),
  quitReason: z.string().max(255).optional().default('个人原因离职'),
});
export class QuitHrmEmployeeDto extends createZodDto(QuitHrmEmployeeSchema) {}

export const CreateHrmContractSchema = z.object({
  employeeId: z.coerce.number().int(),
  contractNo: z.string().min(1).max(64),
  type: z.coerce.number().int().min(1).max(3).optional().default(1),
  startDate: RequiredDateString('合同开始日期'),
  endDate: OptionalDateString('合同结束日期'),
  remark: z.string().max(500).nullable().optional(),
});
export class CreateHrmContractDto extends createZodDto(CreateHrmContractSchema) {}

// ================= Attendance =================

export const HrmClockSchema = z.object({
  employeeId: z.coerce.number().int(),
  clockDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  location: z.string().max(255).optional(),
});
export class HrmClockDto extends createZodDto(HrmClockSchema) {}

export const CreateHrmLeaveSchema = z.object({
  employeeId: z.coerce.number().int(),
  leaveType: z.coerce.number().int().min(1).max(4),
  startTime: RequiredDateString('开始时间'),
  endTime: RequiredDateString('结束时间'),
  days: z.coerce.number().positive(),
  reason: z.string().min(1).max(500),
});
export class CreateHrmLeaveDto extends createZodDto(CreateHrmLeaveSchema) {}

export const AuditHrmLeaveSchema = z.object({
  approved: z.boolean(),
});
export class AuditHrmLeaveDto extends createZodDto(AuditHrmLeaveSchema) {}

// ================= Insurance, Payroll & Performance =================

export const CreateHrmInsuranceSchemeSchema = z.object({
  name: z.string().min(1).max(100),
  city: z.string().max(64).nullable().optional(),
  minBase: z.coerce.number().int().min(0).default(400000),
  maxBase: z.coerce.number().int().min(0).default(3000000),
  personalRate: z.coerce.number().min(0).max(1).default(0.105),
  companyRate: z.coerce.number().min(0).max(1).default(0.28),
  status: z.enum(CommonStatus).optional().default('ENABLE'),
});
export class CreateHrmInsuranceSchemeDto extends createZodDto(CreateHrmInsuranceSchemeSchema) {}

export const CalculateHrmPayrollSchema = z.object({
  employeeId: z.coerce.number().int(),
  month: z.string().regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM'),
  bonus: z.coerce.number().int().min(0).optional().default(0),
  allowance: z.coerce.number().int().min(0).optional().default(0),
});
export class CalculateHrmPayrollDto extends createZodDto(CalculateHrmPayrollSchema) {}

export const HrmPayrollQuerySchema = PaginationQuerySchema.extend({
  employeeId: z.coerce.number().int().optional(),
  month: z.string().optional(),
  status: z.coerce.number().int().optional(),
});
export class HrmPayrollQueryDto extends createZodDto(HrmPayrollQuerySchema) {}

export const CreateHrmPerformanceSchema = z.object({
  employeeId: z.coerce.number().int(),
  period: z.string().min(1).max(32),
});
export class CreateHrmPerformanceDto extends createZodDto(CreateHrmPerformanceSchema) {}

export const EvaluateHrmPerformanceSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  comment: z.string().max(500).optional(),
});
export class EvaluateHrmPerformanceDto extends createZodDto(EvaluateHrmPerformanceSchema) {}
