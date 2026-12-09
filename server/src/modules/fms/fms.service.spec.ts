import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { FmsService } from './fms.service';

describe('FmsService', () => {
  let service: FmsService;

  const mockTx = {
    fmsClosingPeriod: { upsert: jest.fn() },
    fmsAccountSet: { update: jest.fn() },
  };

  const mockPrisma = {
    fmsClosingPeriod: { findUnique: jest.fn() },
    fmsVoucher: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    fmsSubject: { findMany: jest.fn() },
    fmsAccountSet: { findUnique: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FmsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<FmsService>(FmsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('createVoucher 借贷不平衡时应抛出 BadRequestException', async () => {
    mockPrisma.fmsClosingPeriod.findUnique.mockResolvedValueOnce(null);

    await expect(
      service.createVoucher(1, {
        accountSetId: 1,
        period: '2026-12',
        voucherWord: '记',
        voucherDate: '2026-12-09',
        entries: [
          { digest: '收款', subjectId: 1001, debit: 5000, credit: 0 },
          { digest: '主营业务收入', subjectId: 6001, debit: 0, credit: 4000 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('getTrialBalance 与 getFinancialStatements 应准确核算科目余额并验证资产负债恒等式', async () => {
    mockPrisma.fmsSubject.findMany.mockResolvedValueOnce([
      {
        id: 1,
        code: '1002',
        name: '银行存款',
        category: 1,
        balanceDir: 1,
        initialBalance: 100000,
      },
      {
        id: 2,
        code: '4001',
        name: '实收资本',
        category: 3,
        balanceDir: -1,
        initialBalance: 100000,
      },
      {
        id: 3,
        code: '6001',
        name: '主营业务收入',
        category: 5,
        balanceDir: -1,
        initialBalance: 0,
      },
    ]);
    mockPrisma.fmsVoucher.findMany.mockResolvedValueOnce([
      {
        id: 10,
        status: 30,
        entries: [
          { subjectId: 1, debit: 50000, credit: 0 },
          { subjectId: 3, debit: 0, credit: 50000 },
        ],
      },
    ]);

    const statements = await service.getFinancialStatements(1, '2026-12');
    expect(statements.balanceSheet.totalAssets).toBe(150000);
    expect(statements.balanceSheet.totalEquity).toBe(100000);
    expect(statements.balanceSheet.undistributedProfit).toBe(50000);
    expect(statements.balanceSheet.balanced).toBe(true);
    expect(statements.incomeStatement.netProfit).toBe(50000);
  });

  it('closePeriod 存在未过账凭证时应阻止结账，全部过账后推进至下一会计期间', async () => {
    mockPrisma.fmsAccountSet.findUnique.mockResolvedValueOnce({
      id: 1,
      currentPeriod: '2026-12',
    });
    mockPrisma.fmsVoucher.count.mockResolvedValueOnce(2);

    await expect(service.closePeriod(1, '2026-12', 1)).rejects.toThrow(
      BadRequestException,
    );

    mockPrisma.fmsAccountSet.findUnique.mockResolvedValueOnce({
      id: 1,
      currentPeriod: '2026-12',
    });
    mockPrisma.fmsVoucher.count.mockResolvedValueOnce(0);
    mockTx.fmsClosingPeriod.upsert.mockResolvedValueOnce({
      period: '2026-12',
      closed: true,
    });
    mockTx.fmsAccountSet.update.mockResolvedValueOnce({
      id: 1,
      currentPeriod: '2027-01',
    });

    const res = await service.closePeriod(1, '2026-12', 1);
    expect(res.accountSet.currentPeriod).toBe('2027-01');
  });
});
