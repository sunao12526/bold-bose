import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class HrmService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Employee & Contract =================

  async findEmployees(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.jobNumber) where.jobNumber = { contains: query.jobNumber };
    if (query?.deptId) where.deptId = Number(query.deptId);
    if (query?.workStatus) where.workStatus = Number(query.workStatus);

    return paginateQuery(this.prisma, 'hrmEmployee', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneEmployee(id: number) {
    const emp = await this.prisma.hrmEmployee.findUnique({ where: { id } });
    if (!emp) throw new NotFoundException('员工档案不存在');
    return emp;
  }

  async createEmployee(data: any) {
    const dup = await this.prisma.hrmEmployee.findUnique({
      where: { jobNumber: data.jobNumber },
    });
    if (dup) throw new BadRequestException(`工号 [${data.jobNumber}] 已存在`);

    return this.prisma.hrmEmployee.create({
      data: {
        jobNumber: data.jobNumber,
        name: data.name,
        mobile: data.mobile,
        email: data.email ?? null,
        deptId: data.deptId ?? null,
        post: data.post ?? null,
        workStatus: data.workStatus ?? 2,
        entryDate: new Date(data.entryDate),
        baseSalary: data.baseSalary ?? 0,
        schemeId: data.schemeId ?? null,
        userId: data.userId ?? null,
      },
    });
  }

  async updateEmployee(id: number, data: any) {
    await this.findOneEmployee(id);
    const updateData: any = { ...data };
    if (data.entryDate) updateData.entryDate = new Date(data.entryDate);
    return this.prisma.hrmEmployee.update({ where: { id }, data: updateData });
  }

  async regularizeEmployee(id: number) {
    const emp = await this.findOneEmployee(id);
    if (emp.workStatus === 3) {
      throw new BadRequestException('已离职员工无法转正');
    }
    return this.prisma.hrmEmployee.update({
      where: { id },
      data: { workStatus: 1, regularDate: new Date() },
    });
  }

  async quitEmployee(id: number, quitDate: string, quitReason: string) {
    const emp = await this.findOneEmployee(id);
    if (emp.workStatus === 3) {
      throw new BadRequestException('该员工已办理离职');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.hrmEmployee.update({
        where: { id },
        data: {
          workStatus: 3,
          quitDate: new Date(quitDate),
          quitReason,
        },
      });
      await tx.hrmEmployeeContract.updateMany({
        where: { employeeId: id, status: 1 },
        data: { status: 2 },
      });
      return updated;
    });
  }

  async findContracts(employeeId?: number) {
    return this.prisma.hrmEmployeeContract.findMany({
      where: employeeId ? { employeeId } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createContract(data: any) {
    await this.findOneEmployee(data.employeeId);
    return this.prisma.hrmEmployeeContract.create({
      data: {
        employeeId: data.employeeId,
        contractNo: data.contractNo,
        type: data.type ?? 1,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
        status: 1,
        remark: data.remark ?? null,
      },
    });
  }

  // ================= Attendance Clock & Leave =================

  async clockInOut(employeeId: number, clockDate?: string, location?: string) {
    await this.findOneEmployee(employeeId);
    const now = new Date();
    const dateKey =
      clockDate ||
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const existing = await this.prisma.hrmAttendanceClock.findUnique({
      where: { employeeId_clockDate: { employeeId, clockDate: dateKey } },
    });

    if (!existing) {
      return this.prisma.hrmAttendanceClock.create({
        data: {
          employeeId,
          clockDate: dateKey,
          clockInAt: now,
          status: 1,
          location: location ?? null,
        },
      });
    }

    return this.prisma.hrmAttendanceClock.update({
      where: { id: existing.id },
      data: {
        clockOutAt: now,
        ...(location ? { location } : {}),
      },
    });
  }

  async findClocks(employeeId?: number) {
    return this.prisma.hrmAttendanceClock.findMany({
      where: employeeId ? { employeeId } : {},
      orderBy: { id: 'desc' },
    });
  }

  async findLeaves(employeeId?: number) {
    return this.prisma.hrmAttendanceLeave.findMany({
      where: employeeId ? { employeeId } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createLeave(data: any) {
    await this.findOneEmployee(data.employeeId);
    return this.prisma.hrmAttendanceLeave.create({
      data: {
        employeeId: data.employeeId,
        leaveType: data.leaveType,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
        days: data.days,
        reason: data.reason,
        status: 10,
      },
    });
  }

  async auditLeave(id: number, approved: boolean) {
    const leave = await this.prisma.hrmAttendanceLeave.findUnique({
      where: { id },
    });
    if (!leave) throw new NotFoundException('请假申请不存在');
    if (leave.status !== 10) {
      throw new BadRequestException('该请假申请已审批');
    }
    return this.prisma.hrmAttendanceLeave.update({
      where: { id },
      data: { status: approved ? 20 : 30, auditTime: new Date() },
    });
  }

  // ================= Insurance, Payroll & Performance =================

  async findInsuranceSchemes() {
    return this.prisma.hrmInsuranceScheme.findMany({ orderBy: { id: 'desc' } });
  }

  async createInsuranceScheme(data: any) {
    return this.prisma.hrmInsuranceScheme.create({ data });
  }

  computeIncomeTax(taxableCents: number): number {
    if (taxableCents <= 0) return 0;
    const yuan = taxableCents / 100;
    let taxYuan = 0;
    if (yuan <= 3000) taxYuan = yuan * 0.03;
    else if (yuan <= 12000) taxYuan = yuan * 0.1 - 210;
    else if (yuan <= 25000) taxYuan = yuan * 0.2 - 1410;
    else if (yuan <= 35000) taxYuan = yuan * 0.25 - 2660;
    else if (yuan <= 55000) taxYuan = yuan * 0.3 - 4410;
    else if (yuan <= 80000) taxYuan = yuan * 0.35 - 7160;
    else taxYuan = yuan * 0.45 - 15160;
    return Math.max(0, Math.round(taxYuan * 100));
  }

  async calculateMonthlyPayroll(data: {
    employeeId: number;
    month: string;
    bonus?: number;
    allowance?: number;
  }) {
    const emp = await this.findOneEmployee(data.employeeId);
    const bonus = data.bonus ?? 0;
    const allowance = data.allowance ?? 0;

    let personalInsurance = 0;
    let companyInsurance = 0;

    if (emp.schemeId) {
      const scheme = await this.prisma.hrmInsuranceScheme.findUnique({
        where: { id: emp.schemeId },
      });
      if (scheme) {
        const socialBase = Math.min(
          scheme.maxBase,
          Math.max(scheme.minBase, emp.baseSalary),
        );
        personalInsurance = Math.round(socialBase * scheme.personalRate);
        companyInsurance = Math.round(socialBase * scheme.companyRate);
      }
    }

    const gross = emp.baseSalary + bonus + allowance;
    const taxableCents = Math.max(0, gross - personalInsurance - 500000);
    const incomeTax = this.computeIncomeTax(taxableCents);
    const actualPay = Math.max(0, gross - personalInsurance - incomeTax);

    return this.prisma.hrmPayrollRecord.upsert({
      where: { employeeId_month: { employeeId: emp.id, month: data.month } },
      update: {
        baseSalary: emp.baseSalary,
        bonus,
        allowance,
        personalInsurance,
        companyInsurance,
        incomeTax,
        actualPay,
      },
      create: {
        employeeId: emp.id,
        month: data.month,
        baseSalary: emp.baseSalary,
        bonus,
        allowance,
        personalInsurance,
        companyInsurance,
        incomeTax,
        actualPay,
        status: 0,
      },
    });
  }

  async findPayrolls(query: any) {
    const where: any = {};
    if (query?.employeeId) where.employeeId = Number(query.employeeId);
    if (query?.month) where.month = query.month;
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'hrmPayrollRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async paySalary(id: number) {
    const record = await this.prisma.hrmPayrollRecord.findUnique({
      where: { id },
    });
    if (!record) throw new NotFoundException('薪资核算记录不存在');
    if (record.status === 1) {
      throw new BadRequestException('该条薪资已发放');
    }
    return this.prisma.hrmPayrollRecord.update({
      where: { id },
      data: { status: 1, payTime: new Date() },
    });
  }

  async findPerformances(employeeId?: number) {
    return this.prisma.hrmPerformanceAssessment.findMany({
      where: employeeId ? { employeeId } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createPerformance(data: { employeeId: number; period: string }) {
    await this.findOneEmployee(data.employeeId);
    return this.prisma.hrmPerformanceAssessment.create({
      data: { employeeId: data.employeeId, period: data.period, status: 0 },
    });
  }

  async evaluatePerformance(id: number, score: number, comment?: string) {
    const assessment = await this.prisma.hrmPerformanceAssessment.findUnique({
      where: { id },
    });
    if (!assessment) throw new NotFoundException('绩效评估记录不存在');

    let grade = 'D';
    if (score >= 95) grade = 'S';
    else if (score >= 85) grade = 'A';
    else if (score >= 70) grade = 'B';
    else if (score >= 60) grade = 'C';

    return this.prisma.hrmPerformanceAssessment.update({
      where: { id },
      data: {
        score,
        grade,
        comment: comment ?? null,
        status: 1,
        evalTime: new Date(),
      },
    });
  }

  async getStatisticsSummary() {
    const [
      regularCount,
      probationCount,
      quitCount,
      pendingLeaveCount,
      payrollAgg,
    ] = await Promise.all([
      this.prisma.hrmEmployee.count({ where: { workStatus: 1 } }),
      this.prisma.hrmEmployee.count({ where: { workStatus: 2 } }),
      this.prisma.hrmEmployee.count({ where: { workStatus: 3 } }),
      this.prisma.hrmAttendanceLeave.count({ where: { status: 10 } }),
      this.prisma.hrmPayrollRecord.aggregate({ _sum: { actualPay: true } }),
    ]);

    return {
      activeEmployeeCount: regularCount + probationCount,
      regularCount,
      probationCount,
      quitCount,
      pendingLeaveCount,
      totalActualPay: payrollAgg._sum.actualPay ?? 0,
    };
  }
}
