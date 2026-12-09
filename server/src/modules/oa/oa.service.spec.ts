import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { OaService } from './oa.service';

describe('OaService', () => {
  let service: OaService;

  const mockTx = {
    oaVehicle: { update: jest.fn() },
    oaVehicleApply: { update: jest.fn() },
  };

  const mockPrisma = {
    oaMeetingRoom: { findUnique: jest.fn() },
    oaMeetingRoomBooking: { findFirst: jest.fn(), create: jest.fn() },
    oaVehicleApply: { findUnique: jest.fn() },
    oaReimbursement: { create: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OaService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<OaService>(OaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('bookMeetingRoom 时段冲突时应抛出 BadRequestException，无冲突则成功预定', async () => {
    mockPrisma.oaMeetingRoom.findUnique.mockResolvedValue({
      id: 1,
      name: '301 大会议室',
      status: CommonStatus.ENABLE,
    });
    mockPrisma.oaMeetingRoomBooking.findFirst.mockResolvedValueOnce({
      id: 9,
      subject: '周会',
    });

    await expect(
      service.bookMeetingRoom(1, {
        roomId: 1,
        subject: '产品评审',
        startTime: '2026-12-10T09:30:00Z',
        endTime: '2026-12-10T10:30:00Z',
      }),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.oaMeetingRoomBooking.findFirst.mockResolvedValueOnce(null);
    mockPrisma.oaMeetingRoomBooking.create.mockResolvedValueOnce({
      id: 10,
      roomId: 1,
      subject: '产品评审',
      status: 1,
    });

    const booking = await service.bookMeetingRoom(1, {
      roomId: 1,
      subject: '产品评审',
      startTime: '2026-12-10T14:00:00Z',
      endTime: '2026-12-10T15:00:00Z',
    });
    expect(booking.id).toBe(10);
  });

  it('returnVehicle 归还公车应更新行驶里程并将车辆恢复为空闲状态', async () => {
    mockPrisma.oaVehicleApply.findUnique.mockResolvedValueOnce({
      id: 4,
      vehicleId: 2,
      status: 20,
    });
    mockTx.oaVehicle.update.mockResolvedValueOnce({ id: 2, status: 1 });
    mockTx.oaVehicleApply.update.mockResolvedValueOnce({
      id: 4,
      status: 40,
      returnMileage: 12580,
    });

    const res = await service.returnVehicle(4, 12580);
    expect(res.status).toBe(40);
    expect(mockTx.oaVehicle.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: { status: 1, mileage: 12580 },
    });
  });

  it('createReimbursement 应按报销明细自动汇总 totalAmount', async () => {
    mockPrisma.oaReimbursement.create.mockImplementationOnce(
      async ({ data }) => ({ id: 7, ...data }),
    );

    const r = await service.createReimbursement(1, {
      title: '12月上海出差报销',
      details: [
        { category: '高铁票', amount: 55300 },
        { category: '住宿费', amount: 68000 },
      ],
    });
    expect(r.totalAmount).toBe(123300);
  });
});
