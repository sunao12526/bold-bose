import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { PmsService } from './pms.service';

describe('PmsService', () => {
  let service: PmsService;

  const mockTx = {
    pmsWorkItem: {
      update: jest.fn(),
      count: jest.fn(),
    },
    pmsProject: {
      update: jest.fn(),
    },
    pmsWorkLog: {
      create: jest.fn(),
    },
  };

  const mockPrisma = {
    pmsWorkItem: { findUnique: jest.fn() },
    pmsKnowledgeDoc: { findUnique: jest.fn(), update: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PmsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PmsService>(PmsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('updateWorkItemStatus 应更新任务状态并按完成占比重算项目总进度', async () => {
    mockPrisma.pmsWorkItem.findUnique.mockResolvedValueOnce({
      id: 12,
      projectId: 3,
      status: 20,
    });
    mockTx.pmsWorkItem.update.mockResolvedValueOnce({ id: 12, status: 30 });
    mockTx.pmsWorkItem.count
      .mockResolvedValueOnce(4) // total non-closed
      .mockResolvedValueOnce(3); // done
    mockTx.pmsProject.update.mockResolvedValueOnce({ id: 3, progress: 75 });

    const res = await service.updateWorkItemStatus(12, 30);
    expect(res.projectProgress).toBe(75);
    expect(mockTx.pmsProject.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { progress: 75 },
    });
  });

  it('logWorkHours 应写入工时日志并累加工作项 actualHours', async () => {
    mockPrisma.pmsWorkItem.findUnique.mockResolvedValueOnce({
      id: 12,
      actualHours: 2,
    });
    mockTx.pmsWorkLog.create.mockResolvedValueOnce({ id: 90, hours: 3.5 });
    mockTx.pmsWorkItem.update.mockResolvedValueOnce({
      id: 12,
      actualHours: 5.5,
    });

    const res = await service.logWorkHours(1, 12, 3.5, '联调完成');
    expect(res.workItem.actualHours).toBe(5.5);
    expect(mockTx.pmsWorkItem.update).toHaveBeenCalledWith({
      where: { id: 12 },
      data: { actualHours: { increment: 3.5 } },
    });
  });

  it('softDeleteDoc 与 restoreDoc 应正确管理团队知识文档回收站状态', async () => {
    mockPrisma.pmsKnowledgeDoc.findUnique.mockResolvedValueOnce({
      id: 21,
      deletedAt: null,
    });
    mockPrisma.pmsKnowledgeDoc.update.mockResolvedValueOnce({
      id: 21,
      deletedAt: new Date(),
    });

    const deleted = await service.softDeleteDoc(21);
    expect(deleted.deletedAt).toBeInstanceOf(Date);

    mockPrisma.pmsKnowledgeDoc.findUnique.mockResolvedValueOnce({
      id: 21,
      deletedAt: new Date(),
    });
    mockPrisma.pmsKnowledgeDoc.update.mockResolvedValueOnce({
      id: 21,
      deletedAt: null,
    });

    const restored = await service.restoreDoc(21);
    expect(restored.deletedAt).toBeNull();
  });
});
