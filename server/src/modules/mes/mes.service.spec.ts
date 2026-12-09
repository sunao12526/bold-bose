import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { SseService } from '../../shared/sse/sse.service';
import { MesBaseService } from './mes-base.service';
import { MesProductionService } from './mes-production.service';

describe('MES Services', () => {
  let baseService: MesBaseService;
  let productionService: MesProductionService;

  const mockTx = {
    mesFeedback: { update: jest.fn() },
    mesWorkOrder: { update: jest.fn() },
    mesMachinery: { update: jest.fn(), updateMany: jest.fn() },
    mesDvRepair: { create: jest.fn(), update: jest.fn() },
  };

  const mockPrisma = {
    mesProductBom: { findMany: jest.fn() },
    mesFeedback: { findUnique: jest.fn() },
    mesWorkOrder: { findUnique: jest.fn() },
    mesQcRecord: { create: jest.fn() },
    mesAndonRecord: { create: jest.fn() },
    mesMachinery: { findUnique: jest.fn() },
    mesDvRepair: { findUnique: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  const mockSse = {
    broadcast: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MesBaseService,
        MesProductionService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: SseService, useValue: mockSse },
      ],
    }).compile();

    baseService = module.get<MesBaseService>(MesBaseService);
    productionService = module.get<MesProductionService>(MesProductionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('explodeBom 应按产品 BOM 用量准确展开目标产量的物料需求', async () => {
    mockPrisma.mesProductBom.findMany.mockResolvedValueOnce([
      { materialItemId: 101, unit: 'g', quantity: 2.5 },
      { materialItemId: 102, unit: '个', quantity: 1 },
    ]);

    const materials = await baseService.explodeBom(10, 100);
    expect(materials).toEqual([
      { materialItemId: 101, unit: 'g', perUnitQty: 2.5, requiredQty: 250 },
      { materialItemId: 102, unit: '个', perUnitQty: 1, requiredQty: 100 },
    ]);
  });

  it('approveFeedback 报工审核合格数达标后应自动把工单流转为已完成', async () => {
    mockPrisma.mesFeedback.findUnique.mockResolvedValueOnce({
      id: 1,
      workOrderId: 50,
      quantity: 60,
      qualifiedQty: 58,
      defectQty: 2,
      status: 10,
    });
    mockPrisma.mesWorkOrder.findUnique.mockResolvedValueOnce({
      id: 50,
      quantity: 100,
      producedQuantity: 45,
      qualifiedQuantity: 42,
      defectQuantity: 3,
      status: 20,
    });
    mockTx.mesFeedback.update.mockResolvedValueOnce({ id: 1, status: 20 });
    mockTx.mesWorkOrder.update.mockResolvedValueOnce({
      id: 50,
      producedQuantity: 105,
      qualifiedQuantity: 100,
      defectQuantity: 5,
      status: 30,
    });

    const res = await productionService.approveFeedback(1);
    expect(res.workOrder.status).toBe(30);
    expect(mockTx.mesWorkOrder.update).toHaveBeenCalledWith({
      where: { id: 50 },
      data: {
        producedQuantity: 105,
        qualifiedQuantity: 100,
        defectQuantity: 5,
        status: 30,
      },
    });
  });

  it('createAndon 应创建安灯异常单并通过 SSE 实时广播通知', async () => {
    mockPrisma.mesAndonRecord.create.mockResolvedValueOnce({
      id: 8,
      workstationId: 3,
      reason: '贴片机缺料',
      level: 3,
      status: 0,
    });

    const andon = await productionService.createAndon(1, {
      workstationId: 3,
      reason: '贴片机缺料',
      level: 3,
    });

    expect(andon.id).toBe(8);
    expect(mockSse.broadcast).toHaveBeenCalledWith(
      'mes_andon',
      expect.objectContaining({ reason: '贴片机缺料' }),
      2,
    );
  });
});
