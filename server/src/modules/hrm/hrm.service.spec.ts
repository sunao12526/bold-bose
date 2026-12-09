import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { HrmService } from './hrm.service';

describe('HrmService', () => {
  let service: HrmService;

  const mockTx = {
    hrmEmployee: { update: jest.fn() },
    hrmEmployeeContract: { updateMany: jest.fn() },
  };

  const mockPrisma = {
    hrmEmployee: { findUnique: jest.fn() },
    hrmInsuranceScheme: { findUnique: jest.fn() },
    hrmPayrollRecord: { upsert: jest.fn() },
    hrmPerformanceAssessment: { findUnique: jest.fn(), update: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HrmService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<HrmService>(HrmService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('calculateMonthlyPayroll 应按社保基数上下限、起征点 5000 元计算社保与个税及实发薪资', async () => {
    mockPrisma.hrmEmployee.findUnique.mockResolvedValueOnce({
      id: 1,
      baseSalary: 1000000, // 10,000 元
      schemeId: 2,
    });
    mockPrisma.hrmInsuranceScheme.findUnique.mockResolvedValueOnce({
      id: 2,
      minBase: 500000,
      maxBase: 2500000,
      personalRate: 0.1, // 个人社保 1000 元 (100000 分)
      companyRate: 0.25, // 公司社保 2500 元 (250000 分)
    });
    mockPrisma.hrmPayrollRecord.upsert.mockImplementationOnce(
      async ({ create }) => create,
    );

    const payroll = await service.calculateMonthlyPayroll({
      employeeId: 1,
      month: '2026-12',
      bonus: 100000, // 1,000 元奖金
      allowance: 0,
    });

    // 应税总额 = 11000 - 1000(个人社保) - 5000(免征额) = 5000 元 (500000分)
    // 5000元适用 10% - 210 = 290 元 (29000分)
    expect(payroll.personalInsurance).toBe(100000);
    expect(payroll.companyInsurance).toBe(250000);
    expect(payroll.incomeTax).toBe(29000);
    expect(payroll.actualPay).toBe(1100000 - 100000 - 29000);
  });

  it('quitEmployee 办理离职应在事务内自动终止生效中的劳动合同', async () => {
    mockPrisma.hrmEmployee.findUnique.mockResolvedValueOnce({
      id: 5,
      workStatus: 1,
    });
    mockTx.hrmEmployee.update.mockResolvedValueOnce({
      id: 5,
      workStatus: 3,
    });
    mockTx.hrmEmployeeContract.updateMany.mockResolvedValueOnce({ count: 1 });

    const emp = await service.quitEmployee(5, '2026-12-31', '个人发展');
    expect(emp.workStatus).toBe(3);
    expect(mockTx.hrmEmployeeContract.updateMany).toHaveBeenCalledWith({
      where: { employeeId: 5, status: 1 },
      data: { status: 2 },
    });
  });

  it('evaluatePerformance 应按评分自动定级 S/A/B/C/D', async () => {
    mockPrisma.hrmPerformanceAssessment.findUnique.mockResolvedValueOnce({
      id: 10,
      status: 0,
    });
    mockPrisma.hrmPerformanceAssessment.update.mockResolvedValueOnce({
      id: 10,
      score: 96,
      grade: 'S',
      status: 1,
    });

    const res = await service.evaluatePerformance(10, 96, '表现优异');
    expect(res.grade).toBe('S');
    expect(mockPrisma.hrmPerformanceAssessment.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: expect.objectContaining({ score: 96, grade: 'S', status: 1 }),
    });
  });
});
