import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import {
  BargainStatus,
  CombinationStatus,
  MallGroupBargainService,
} from './group-bargain.service';

describe('MallGroupBargainService', () => {
  let service: MallGroupBargainService;

  const mockTx = {
    mallCombinationRecord: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    mallBargainActivity: {
      updateMany: jest.fn(),
    },
    mallBargainRecord: {
      create: jest.fn(),
      update: jest.fn(),
    },
    mallBargainHelp: {
      create: jest.fn(),
    },
  };

  const mockPrisma = {
    mallCombinationActivity: { findUnique: jest.fn() },
    mallCombinationRecord: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    mallBargainActivity: { findUnique: jest.fn() },
    mallBargainRecord: {
      findUnique: jest.fn(),
      count: jest.fn(),
    },
    mallBargainHelp: {
      findUnique: jest.fn(),
      count: jest.fn(),
    },
    memberUser: { findUnique: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MallGroupBargainService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MallGroupBargainService>(MallGroupBargainService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('拼团参团达到成团人数时应将团长与全部团员状态更新为成功', async () => {
    const now = Date.now();
    mockPrisma.mallCombinationActivity.findUnique.mockResolvedValueOnce({
      id: 10,
      spuId: 100,
      status: CommonStatus.ENABLE,
      startTime: new Date(now - 3600_000),
      endTime: new Date(now + 3600_000),
      userSize: 2,
      limitDuration: 24,
      virtualGroup: false,
      products: [{ skuId: 1001, combinationPrice: 4900 }],
    });
    mockPrisma.memberUser.findUnique.mockResolvedValueOnce({
      nickname: '李四',
      avatar: null,
    });
    mockPrisma.mallCombinationRecord.findUnique.mockResolvedValueOnce({
      id: 500,
      activityId: 10,
      userId: 1,
      status: CombinationStatus.IN_PROGRESS,
      userSize: 2,
      userCount: 1,
      virtualGroup: false,
      expireTime: new Date(now + 3600_000),
      startTime: new Date(now - 1000),
    });
    mockPrisma.mallCombinationRecord.findFirst.mockResolvedValueOnce(null);
    mockTx.mallCombinationRecord.create.mockResolvedValueOnce({
      id: 501,
      headId: 500,
      status: CombinationStatus.SUCCESS,
      userCount: 2,
    });
    mockTx.mallCombinationRecord.updateMany.mockResolvedValueOnce({ count: 2 });

    const res = await service.joinOrCreateGroup(2, {
      activityId: 10,
      skuId: 1001,
      headId: 500,
    });

    expect(res.status).toBe(CombinationStatus.SUCCESS);
    expect(mockTx.mallCombinationRecord.updateMany).toHaveBeenCalledWith({
      where: { OR: [{ id: 500 }, { headId: 500 }] },
      data: expect.objectContaining({
        userCount: 2,
        status: CombinationStatus.SUCCESS,
      }),
    });
  });

  it('砍价助力触达底价时应自动更新为成功且禁止同一好友重复砍价', async () => {
    const future = new Date(Date.now() + 3600_000);
    mockPrisma.mallBargainRecord.findUnique.mockResolvedValueOnce({
      id: 88,
      activityId: 3,
      userId: 1,
      bargainFirstPrice: 1000,
      bargainPrice: 550,
      status: BargainStatus.IN_PROGRESS,
      endTime: future,
    });
    mockPrisma.mallBargainActivity.findUnique.mockResolvedValueOnce({
      id: 3,
      bargainMinPrice: 500,
      bargainCount: 10,
      randomMinPrice: 10,
      randomMaxPrice: 100,
    });
    mockPrisma.mallBargainHelp.findUnique.mockResolvedValueOnce(null);
    mockPrisma.mallBargainHelp.count.mockResolvedValueOnce(1);
    mockTx.mallBargainHelp.create.mockResolvedValueOnce({
      id: 901,
      reducePrice: 50,
    });
    mockTx.mallBargainRecord.update.mockResolvedValueOnce({
      id: 88,
      bargainPrice: 500,
      status: BargainStatus.SUCCESS,
    });

    const result = await service.helpBargain(99, 88, 80);
    expect(result.help.reducePrice).toBe(50);
    expect(result.record.bargainPrice).toBe(500);
    expect(result.record.status).toBe(BargainStatus.SUCCESS);

    // 同一好友重复助力应报错
    mockPrisma.mallBargainRecord.findUnique.mockResolvedValueOnce({
      id: 88,
      activityId: 3,
      userId: 1,
      bargainPrice: 550,
      status: BargainStatus.IN_PROGRESS,
      endTime: future,
    });
    mockPrisma.mallBargainActivity.findUnique.mockResolvedValueOnce({
      id: 3,
      bargainMinPrice: 500,
      bargainCount: 10,
    });
    mockPrisma.mallBargainHelp.findUnique.mockResolvedValueOnce({ id: 901 });

    await expect(service.helpBargain(99, 88)).rejects.toThrow(
      BadRequestException,
    );
  });
});
