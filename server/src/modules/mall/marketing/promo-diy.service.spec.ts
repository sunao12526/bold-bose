import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { MallPromoDiyService } from './promo-diy.service';

describe('MallPromoDiyService', () => {
  let service: MallPromoDiyService;

  const mockTx = {
    mallDiyTemplate: {
      updateMany: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockPrisma = {
    mallDiyTemplate: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    mallDiyPage: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MallPromoDiyService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MallPromoDiyService>(MallPromoDiyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('calculateRewardDiscount 应支持多档满减与满折并计算最优优惠金额', () => {
    const rules = [
      { limitPrice: 10000, discountPrice: 1000 }, // 满 100 减 10
      { limitPrice: 20000, discountPrice: 3000 }, // 满 200 减 30
      { limitPrice: 30000, discountPercent: 80 }, // 满 300 打 8 折（省 60）
    ];

    expect(service.calculateRewardDiscount(8000, rules)).toBe(0);
    expect(service.calculateRewardDiscount(15000, rules)).toBe(1000);
    expect(service.calculateRewardDiscount(25000, rules)).toBe(3000);
    expect(service.calculateRewardDiscount(30000, rules)).toBe(6000);
  });

  it('useTemplate 应在事务内停用旧模板并启用目标模板', async () => {
    mockPrisma.mallDiyTemplate.findUnique.mockResolvedValueOnce({
      id: 2,
      name: '双十二大促模板',
      used: false,
    });
    mockTx.mallDiyTemplate.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.mallDiyTemplate.update.mockResolvedValueOnce({
      id: 2,
      name: '双十二大促模板',
      used: true,
    });

    const updated = await service.useTemplate(2);
    expect(updated.used).toBe(true);
    expect(mockTx.mallDiyTemplate.updateMany).toHaveBeenCalledWith({
      where: { id: { not: 2 }, used: true },
      data: { used: false },
    });
  });
});
