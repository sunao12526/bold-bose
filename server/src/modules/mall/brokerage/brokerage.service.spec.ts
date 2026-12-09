import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import {
  BrokerageBizType,
  BrokerageRecordStatus,
  BrokerageWithdrawStatus,
  MallBrokerageService,
} from './brokerage.service';

describe('MallBrokerageService', () => {
  let service: MallBrokerageService;

  const mockTx = {
    mallBrokerageUser: {
      update: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
    mallBrokerageRecord: {
      create: jest.fn(),
      update: jest.fn(),
    },
    mallBrokerageWithdraw: {
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockPrisma = {
    mallBrokerageUser: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    mallBrokerageRecord: {
      findUnique: jest.fn(),
    },
    mallBrokerageWithdraw: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MallBrokerageService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MallBrokerageService>(MallBrokerageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('bindUser 应防止循环绑定推广关系', async () => {
    mockPrisma.mallBrokerageUser.findUnique
      .mockResolvedValueOnce({ userId: 1, bindUserId: null }) // ensureBrokerageUser(1)
      .mockResolvedValueOnce({ userId: 2, brokerageEnabled: true, bindUserId: 1 }) // target 2
      .mockResolvedValueOnce({ bindUserId: 1 }); // cycle check walks 2 -> 1

    await expect(service.bindUser(1, 2)).rejects.toThrow(BadRequestException);
  });

  it('settleOrderBrokerage 应为一级/二级推广员分别计算并写入冻结佣金', async () => {
    mockPrisma.mallBrokerageUser.findUnique
      .mockResolvedValueOnce({ userId: 100, bindUserId: 10 }) // buyer
      .mockResolvedValueOnce({
        userId: 10,
        bindUserId: 1,
        brokerageEnabled: true,
        price: 0,
        frozenPrice: 0,
      }) // level 1
      .mockResolvedValueOnce({
        userId: 1,
        bindUserId: null,
        brokerageEnabled: true,
        price: 0,
        frozenPrice: 0,
      }); // level 2

    mockTx.mallBrokerageUser.update
      .mockResolvedValueOnce({ userId: 10, price: 0, frozenPrice: 1000 })
      .mockResolvedValueOnce({ userId: 1, price: 0, frozenPrice: 500 });
    mockTx.mallBrokerageRecord.create
      .mockResolvedValueOnce({
        id: 1,
        userId: 10,
        bizType: BrokerageBizType.ORDER_FIRST,
        price: 1000,
        status: BrokerageRecordStatus.WAIT_SETTLEMENT,
      })
      .mockResolvedValueOnce({
        id: 2,
        userId: 1,
        bizType: BrokerageBizType.ORDER_SECOND,
        price: 500,
        status: BrokerageRecordStatus.WAIT_SETTLEMENT,
      });

    const records = await service.settleOrderBrokerage({
      orderId: 888,
      buyerUserId: 100,
      payPrice: 10000,
      firstRate: 0.1,
      secondRate: 0.05,
      frozenDays: 7,
    });

    expect(records).toHaveLength(2);
    expect(records[0].price).toBe(1000);
    expect(records[1].price).toBe(500);
    expect(mockTx.mallBrokerageUser.update).toHaveBeenNthCalledWith(1, {
      where: { userId: 10 },
      data: { frozenPrice: { increment: 1000 } },
    });
    expect(mockTx.mallBrokerageUser.update).toHaveBeenNthCalledWith(2, {
      where: { userId: 1 },
      data: { frozenPrice: { increment: 500 } },
    });
  });

  it('auditWithdraw 驳回提现时应在事务中退还佣金到可用余额', async () => {
    mockPrisma.mallBrokerageWithdraw.findUnique.mockResolvedValueOnce({
      id: 77,
      userId: 10,
      totalPrice: 2000,
      status: BrokerageWithdrawStatus.AUDITING,
    });
    mockTx.mallBrokerageUser.update.mockResolvedValueOnce({
      userId: 10,
      price: 2000,
    });
    mockTx.mallBrokerageWithdraw.update.mockResolvedValueOnce({
      id: 77,
      status: BrokerageWithdrawStatus.AUDIT_FAIL,
      auditReason: '账户信息有误',
    });

    const res = await service.auditWithdraw(77, false, '账户信息有误');
    expect(res.status).toBe(BrokerageWithdrawStatus.AUDIT_FAIL);
    expect(mockTx.mallBrokerageUser.update).toHaveBeenCalledWith({
      where: { userId: 10 },
      data: { price: { increment: 2000 } },
    });
  });
});
