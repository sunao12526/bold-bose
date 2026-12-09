import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { ErpStockTradeService } from './erp-stock-trade.service';

describe('ErpStockTradeService', () => {
  let service: ErpStockTradeService;

  const mockTx = {
    erpStock: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    erpStockRecord: {
      create: jest.fn(),
    },
    erpTradeOrder: {
      update: jest.fn(),
    },
  };

  const mockPrisma = {
    erpTradeOrder: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ErpStockTradeService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ErpStockTradeService>(ErpStockTradeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('采购入库单审核通过应自动增加仓库库存并写入库存流水', async () => {
    mockPrisma.erpTradeOrder.findUnique.mockResolvedValueOnce({
      id: 1,
      no: 'PURC1001',
      type: 'PURCHASE_IN',
      status: 10,
      items: [{ productId: 5, warehouseId: 2, count: 50, productPrice: 1000 }],
    });
    mockTx.erpStock.findUnique.mockResolvedValueOnce({
      id: 9,
      productId: 5,
      warehouseId: 2,
      count: 20,
    });
    mockTx.erpStock.update.mockResolvedValueOnce({
      id: 9,
      count: 70,
    });
    mockTx.erpStockRecord.create.mockResolvedValueOnce({ id: 101 });
    mockTx.erpTradeOrder.update.mockResolvedValueOnce({ id: 1, status: 20 });

    const res = await service.updateTradeOrderStatus(1, 20);
    expect(res.status).toBe(20);
    expect(mockTx.erpStock.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: { count: 70 },
    });
    expect(mockTx.erpStockRecord.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: 5,
        warehouseId: 2,
        count: 50,
        totalCount: 70,
        bizType: 'PURCHASE_IN',
      }),
    });
  });

  it('调拨单审核应原子扣减源仓库库存并增加目标仓库库存', async () => {
    mockPrisma.erpTradeOrder.findUnique.mockResolvedValueOnce({
      id: 2,
      no: 'MOVE2001',
      type: 'STOCK_MOVE',
      status: 10,
      items: [{ productId: 5, warehouseId: 1, toWarehouseId: 3, count: 15 }],
    });
    mockTx.erpStock.findUnique
      .mockResolvedValueOnce({ id: 11, productId: 5, warehouseId: 1, count: 30 })
      .mockResolvedValueOnce(null);
    mockTx.erpStock.update.mockResolvedValueOnce({ id: 11, count: 15 });
    mockTx.erpStock.create.mockResolvedValueOnce({ id: 12, count: 15 });
    mockTx.erpStockRecord.create.mockResolvedValue({});
    mockTx.erpTradeOrder.update.mockResolvedValueOnce({ id: 2, status: 20 });

    const res = await service.updateTradeOrderStatus(2, 20);
    expect(res.status).toBe(20);
    expect(mockTx.erpStock.update).toHaveBeenCalledWith({
      where: { id: 11 },
      data: { count: 15 },
    });
    expect(mockTx.erpStock.create).toHaveBeenCalledWith({
      data: { productId: 5, warehouseId: 3, count: 15 },
    });
  });

  it('销售出库单库存不足时应抛出 BadRequestException 并中止事务', async () => {
    mockPrisma.erpTradeOrder.findUnique.mockResolvedValueOnce({
      id: 3,
      no: 'SALE3001',
      type: 'SALE_OUT',
      status: 10,
      items: [{ productId: 5, warehouseId: 1, count: 99 }],
    });
    mockTx.erpStock.findUnique.mockResolvedValueOnce({
      id: 11,
      productId: 5,
      warehouseId: 1,
      count: 10,
    });

    await expect(service.updateTradeOrderStatus(3, 20)).rejects.toThrow(
      BadRequestException,
    );
  });
});
