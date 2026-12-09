import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { CrmBaseService } from './crm-base.service';
import { CrmDealService } from './crm-deal.service';

describe('CRM Services', () => {
  let baseService: CrmBaseService;
  let dealService: CrmDealService;

  const mockTx = {
    crmCustomer: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    crmClue: {
      update: jest.fn(),
    },
    crmContract: {
      update: jest.fn(),
    },
    crmReceivable: {
      update: jest.fn(),
    },
    crmReceivablePlan: {
      updateMany: jest.fn(),
    },
  };

  const mockPrisma = {
    crmClue: { findUnique: jest.fn() },
    crmCustomer: { findUnique: jest.fn(), updateMany: jest.fn() },
    crmContract: { findUnique: jest.fn() },
    crmReceivable: { findUnique: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CrmBaseService,
        CrmDealService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    baseService = module.get<CrmBaseService>(CrmBaseService);
    dealService = module.get<CrmDealService>(CrmDealService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('transformClueToCustomer 应在事务内创建客户并标记线索为已转化', async () => {
    mockPrisma.crmClue.findUnique.mockResolvedValueOnce({
      id: 11,
      name: '康养集团线索',
      ownerUserId: 2,
      transformStatus: false,
      mobile: '13800001111',
    });
    mockTx.crmCustomer.create.mockResolvedValueOnce({
      id: 201,
      name: '康养集团线索',
    });
    mockTx.crmClue.update.mockResolvedValueOnce({
      id: 11,
      transformStatus: true,
      customerId: 201,
    });

    const result = await baseService.transformClueToCustomer(2, 11);
    expect(result.customer.id).toBe(201);
    expect(result.clue.transformStatus).toBe(true);
    expect(mockTx.crmClue.update).toHaveBeenCalledWith({
      where: { id: 11 },
      data: { transformStatus: true, customerId: 201 },
    });
  });

  it('已锁定的客户禁止放入公海', async () => {
    mockPrisma.crmCustomer.findUnique.mockResolvedValueOnce({
      id: 30,
      lockStatus: true,
    });

    await expect(baseService.putCustomerPool(30)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('auditContract 审批通过后应自动把对应客户标记为已成交', async () => {
    mockPrisma.crmContract.findUnique.mockResolvedValueOnce({
      id: 50,
      customerId: 201,
      auditStatus: 10,
    });
    mockTx.crmContract.update.mockResolvedValueOnce({
      id: 50,
      auditStatus: 20,
    });
    mockTx.crmCustomer.updateMany.mockResolvedValueOnce({ count: 1 });

    const contract = await dealService.auditContract(50, true);
    expect(contract.auditStatus).toBe(20);
    expect(mockTx.crmCustomer.updateMany).toHaveBeenCalledWith({
      where: { id: 201 },
      data: { dealStatus: true },
    });
  });

  it('auditReceivable 审批通过后应自动回写关联回款计划的 receivableId', async () => {
    mockPrisma.crmReceivable.findUnique.mockResolvedValueOnce({
      id: 71,
      planId: 8,
      auditStatus: 10,
    });
    mockTx.crmReceivable.update.mockResolvedValueOnce({
      id: 71,
      auditStatus: 20,
    });
    mockTx.crmReceivablePlan.updateMany.mockResolvedValueOnce({ count: 1 });

    const rec = await dealService.auditReceivable(71, true);
    expect(rec.auditStatus).toBe(20);
    expect(mockTx.crmReceivablePlan.updateMany).toHaveBeenCalledWith({
      where: { id: 8 },
      data: { receivableId: 71 },
    });
  });
});
