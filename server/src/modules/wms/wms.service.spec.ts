import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { WmsService } from './wms.service';

describe('WmsService', () => {
  let service: WmsService;

  const mockTx = {
    wmsInventory: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    wmsInventoryHistory: {
      create: jest.fn(),
    },
    wmsOrder: {
      update: jest.fn(),
    },
  };

  const mockPrisma = {
    wmsOrder: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WmsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<WmsService>(WmsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('移库单过账应扣减源仓库存并增加目标仓库存同时写入两条流水', async () => {
    mockPrisma.wmsOrder.findUnique.mockResolvedValueOnce({
      id: 1,
      orderNo: 'MOV1001',
      orderType: 'MOVEMENT',
      warehouseId: 1,
      toWarehouseId: 2,
      status: 0,
      details: [{ itemId: 10, skuCode: 'SKU-A', quantity: 25 }],
    });
    mockTx.wmsInventory.findUnique
      .mockResolvedValueOnce({ id: 5, quantity: 40 })
      .mockResolvedValueOnce(null);
    mockTx.wmsInventory.update.mockResolvedValueOnce({ id: 5, quantity: 15 });
    mockTx.wmsInventory.create.mockResolvedValueOnce({ id: 6, quantity: 25 });
    mockTx.wmsInventoryHistory.create.mockResolvedValue({});
    mockTx.wmsOrder.update.mockResolvedValueOnce({ id: 1, status: 1 });

    const res = await service.executeOrder(1);
    expect(res.status).toBe(1);
    expect(mockTx.wmsInventoryHistory.create).toHaveBeenCalledTimes(2);
    expect(mockTx.wmsInventory.create).toHaveBeenCalledWith({
      data: { warehouseId: 2, itemId: 10, skuCode: 'SKU-A', quantity: 25 },
    });
  });

  it('盘点单过账应按实际盘点数量与现存数量差额自动调平库存', async () => {
    mockPrisma.wmsOrder.findUnique.mockResolvedValueOnce({
      id: 2,
      orderNo: 'CHK2001',
      orderType: 'CHECK',
      warehouseId: 1,
      status: 0,
      details: [{ itemId: 10, skuCode: '', quantity: 0, targetQuantity: 35 }],
    });
    mockTx.wmsInventory.findUnique
      .mockResolvedValueOnce({ id: 5, quantity: 30 })
      .mockResolvedValueOnce({ id: 5, quantity: 30 });
    mockTx.wmsInventory.update.mockResolvedValueOnce({ id: 5, quantity: 35 });
    mockTx.wmsInventoryHistory.create.mockResolvedValueOnce({ id: 99 });
    mockTx.wmsOrder.update.mockResolvedValueOnce({ id: 2, status: 1 });

    const res = await service.executeOrder(2);
    expect(res.status).toBe(1);
    expect(mockTx.wmsInventoryHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        orderType: 'CHECK',
        deltaQty: 5,
        afterQty: 35,
      }),
    });
  });

  it('出库库存不足时应抛出 BadRequestException', async () => {
    mockPrisma.wmsOrder.findUnique.mockResolvedValueOnce({
      id: 3,
      orderNo: 'SHP3001',
      orderType: 'SHIPMENT',
      warehouseId: 1,
      status: 0,
      details: [{ itemId: 10, quantity: 100 }],
    });
    mockTx.wmsInventory.findUnique.mockResolvedValueOnce({
      id: 5,
      quantity: 12,
    });

    await expect(service.executeOrder(3)).rejects.toThrow(BadRequestException);
  });
});
