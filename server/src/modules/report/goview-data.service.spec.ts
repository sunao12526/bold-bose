import { BadRequestException } from '@nestjs/common';
import { MallOrderStatus } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { GoViewDataService } from './goview-data.service';

describe('GoViewDataService', () => {
  let service: GoViewDataService;

  const mockPrisma = {
    $queryRawUnsafe: jest.fn(),
    mallOrder: { findMany: jest.fn() },
    memberUser: { findMany: jest.fn() },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoViewDataService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<GoViewDataService>(GoViewDataService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('应拦截非 SELECT 语句、注释符、分号多语句及危险关键字', () => {
    const invalidSqls = [
      '',
      'DELETE FROM users',
      'UPDATE users SET status = 1',
      'SELECT * FROM users; DROP TABLE users',
      'SELECT * FROM users -- comment',
      'SELECT /* block */ * FROM users',
      'SELECT * FROM users WHERE id = 1 OR pg_sleep(5) = 0',
      'SELECT id INTO new_table FROM users',
    ];

    for (const sql of invalidSqls) {
      expect(() => service.validateReadOnlySql(sql)).toThrow(
        BadRequestException,
      );
    }
  });

  it('合法 SELECT 应去除末尾分号并包装 LIMIT 500，同时将 BigInt 转为 Number 并返回标准 dimensions/source', async () => {
    mockPrisma.$queryRawUnsafe.mockResolvedValueOnce([
      { category: '保健食品', total_count: BigInt(42), amount: 188.5 },
      { category: '营养补剂', total_count: BigInt(15), amount: 99 },
    ]);

    const result = await service.getDataBySQL(
      'SELECT category, COUNT(*) AS total_count, SUM(amount) AS amount FROM orders GROUP BY category;',
    );

    expect(mockPrisma.$queryRawUnsafe).toHaveBeenCalledWith(
      'SELECT * FROM (SELECT category, COUNT(*) AS total_count, SUM(amount) AS amount FROM orders GROUP BY category) AS _goview_sub LIMIT 500',
    );
    expect(result).toEqual({
      dimensions: ['category', 'total_count', 'amount'],
      source: [
        { category: '保健食品', total_count: 42, amount: 188.5 },
        { category: '营养补剂', total_count: 15, amount: 99 },
      ],
    });
  });

  it('getOrderSummaryData 应按天聚合并返回 GoView 标准维度数组', async () => {
    const today = new Date();
    mockPrisma.mallOrder.findMany.mockResolvedValueOnce([
      { createdAt: today, payPrice: 12500, status: MallOrderStatus.COMPLETED },
      { createdAt: today, payPrice: 5000, status: MallOrderStatus.UNPAID },
    ]);
    mockPrisma.memberUser.findMany.mockResolvedValueOnce([{ createdAt: today }]);

    const summary = await service.getOrderSummaryData(3);
    expect(summary.dimensions).toEqual([
      '日期',
      '订单数',
      '交易额元',
      '新增会员数',
    ]);
    expect(summary.source).toHaveLength(3);
    const lastDay = summary.source[summary.source.length - 1];
    expect(lastDay['订单数']).toBe(2);
    expect(lastDay['交易额元']).toBe(125);
    expect(lastDay['新增会员数']).toBe(1);
  });
});
