import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class OaService {
  constructor(private readonly prisma: PrismaService) {}

  private genNo(prefix: string): string {
    return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;
  }

  // ================= Announcement & Schedule =================

  async findAnnouncements(query: any) {
    const where: any = {};
    if (query?.title) where.title = { contains: query.title };
    if (query?.type) where.type = Number(query.type);

    return paginateQuery(this.prisma, 'oaAnnouncement', query || {}, {
      where,
      orderBy: [{ top: 'desc' }, { id: 'desc' }],
    });
  }

  async createAnnouncement(userId: number, data: any) {
    return this.prisma.oaAnnouncement.create({
      data: {
        title: data.title,
        type: data.type ?? 1,
        content: data.content,
        top: data.top ?? false,
        status: data.status ?? 1,
        publishAt: data.status === 1 || data.status === undefined ? new Date() : null,
        creatorId: userId,
      },
    });
  }

  async updateAnnouncement(id: number, data: any) {
    const ann = await this.prisma.oaAnnouncement.findUnique({ where: { id } });
    if (!ann) throw new NotFoundException('OA 公告不存在');
    return this.prisma.oaAnnouncement.update({ where: { id }, data });
  }

  async removeAnnouncement(id: number) {
    const ann = await this.prisma.oaAnnouncement.findUnique({ where: { id } });
    if (!ann) throw new NotFoundException('OA 公告不存在');
    return this.prisma.oaAnnouncement.delete({ where: { id } });
  }

  async findMySchedules(userId: number) {
    return this.prisma.oaSchedule.findMany({
      where: { userId },
      orderBy: { startTime: 'asc' },
    });
  }

  async createSchedule(userId: number, data: any) {
    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);
    if (endTime <= startTime) {
      throw new BadRequestException('日程结束时间必须晚于开始时间');
    }

    return this.prisma.oaSchedule.create({
      data: {
        userId,
        title: data.title,
        content: data.content ?? null,
        startTime,
        endTime,
        location: data.location ?? null,
        allDay: data.allDay ?? false,
      },
    });
  }

  async removeSchedule(id: number) {
    const s = await this.prisma.oaSchedule.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('日程不存在');
    return this.prisma.oaSchedule.delete({ where: { id } });
  }

  // ================= Meeting Room & Conflict Detection =================

  async findMeetingRooms() {
    return this.prisma.oaMeetingRoom.findMany({ orderBy: { id: 'asc' } });
  }

  async createMeetingRoom(data: any) {
    return this.prisma.oaMeetingRoom.create({ data });
  }

  async findMeetingBookings(roomId?: number) {
    return this.prisma.oaMeetingRoomBooking.findMany({
      where: roomId ? { roomId } : {},
      orderBy: { startTime: 'desc' },
    });
  }

  async bookMeetingRoom(userId: number, data: any) {
    const room = await this.prisma.oaMeetingRoom.findUnique({
      where: { id: data.roomId },
    });
    if (!room || room.status !== CommonStatus.ENABLE) {
      throw new NotFoundException('会议室不存在或已停用');
    }

    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);
    if (endTime <= startTime) {
      throw new BadRequestException('会议结束时间必须晚于开始时间');
    }

    const conflict = await this.prisma.oaMeetingRoomBooking.findFirst({
      where: {
        roomId: room.id,
        status: 1,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });
    if (conflict) {
      throw new BadRequestException(
        `会议室 [${room.name}] 在所选时段与 [${conflict.subject}] 冲突`,
      );
    }

    return this.prisma.oaMeetingRoomBooking.create({
      data: {
        roomId: room.id,
        userId,
        subject: data.subject,
        startTime,
        endTime,
        attendees: data.attendees ?? [],
        status: 1,
      },
    });
  }

  async cancelBooking(id: number) {
    const booking = await this.prisma.oaMeetingRoomBooking.findUnique({
      where: { id },
    });
    if (!booking) throw new NotFoundException('会议预定记录不存在');
    return this.prisma.oaMeetingRoomBooking.update({
      where: { id },
      data: { status: 0 },
    });
  }

  // ================= Vehicle / Seal / Reimbursement / OfficialDoc =================

  async findVehicles() {
    return this.prisma.oaVehicle.findMany({ orderBy: { id: 'desc' } });
  }

  async createVehicle(data: any) {
    return this.prisma.oaVehicle.create({ data });
  }

  async findVehicleApplies() {
    return this.prisma.oaVehicleApply.findMany({ orderBy: { id: 'desc' } });
  }

  async createVehicleApply(userId: number, data: any) {
    const vehicle = await this.prisma.oaVehicle.findUnique({
      where: { id: data.vehicleId },
    });
    if (!vehicle) throw new NotFoundException('公车档案不存在');

    return this.prisma.oaVehicleApply.create({
      data: {
        vehicleId: vehicle.id,
        userId,
        destination: data.destination,
        reason: data.reason,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
        status: 10,
      },
    });
  }

  async auditVehicleApply(id: number, approved: boolean) {
    const apply = await this.prisma.oaVehicleApply.findUnique({ where: { id } });
    if (!apply) throw new NotFoundException('用车申请不存在');
    if (apply.status !== 10) {
      throw new BadRequestException('该用车申请已审批');
    }

    return this.prisma.$transaction(async (tx) => {
      if (approved) {
        await tx.oaVehicle.update({
          where: { id: apply.vehicleId },
          data: { status: 2 },
        });
      }
      return tx.oaVehicleApply.update({
        where: { id },
        data: { status: approved ? 20 : 30 },
      });
    });
  }

  async returnVehicle(id: number, returnMileage: number) {
    const apply = await this.prisma.oaVehicleApply.findUnique({ where: { id } });
    if (!apply) throw new NotFoundException('用车申请不存在');
    if (apply.status !== 20) {
      throw new BadRequestException('仅审批出行中的申请可办理归还');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.oaVehicle.update({
        where: { id: apply.vehicleId },
        data: { status: 1, mileage: returnMileage },
      });
      return tx.oaVehicleApply.update({
        where: { id },
        data: {
          status: 40,
          returnAt: new Date(),
          returnMileage,
        },
      });
    });
  }

  async findSeals() {
    return this.prisma.oaSeal.findMany({ orderBy: { id: 'desc' } });
  }

  async createSeal(data: any) {
    return this.prisma.oaSeal.create({ data });
  }

  async findSealApplies() {
    return this.prisma.oaSealApply.findMany({ orderBy: { id: 'desc' } });
  }

  async createSealApply(userId: number, data: any) {
    const seal = await this.prisma.oaSeal.findUnique({
      where: { id: data.sealId },
    });
    if (!seal) throw new NotFoundException('印章不存在');

    return this.prisma.oaSealApply.create({
      data: {
        sealId: seal.id,
        userId,
        title: data.title,
        count: data.count ?? 1,
        reason: data.reason,
        status: 10,
      },
    });
  }

  async auditSealApply(id: number, approved: boolean) {
    const apply = await this.prisma.oaSealApply.findUnique({ where: { id } });
    if (!apply) throw new NotFoundException('用印申请不存在');
    return this.prisma.oaSealApply.update({
      where: { id },
      data: { status: approved ? 20 : 30, auditTime: new Date() },
    });
  }

  async findReimbursements(userId?: number) {
    return this.prisma.oaReimbursement.findMany({
      where: userId ? { userId } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createReimbursement(userId: number, data: any) {
    const totalAmount = (data.details || []).reduce(
      (sum: number, item: any) => sum + Number(item.amount || 0),
      0,
    );

    return this.prisma.oaReimbursement.create({
      data: {
        no: data.no || this.genNo('BX'),
        userId,
        type: data.type ?? 1,
        title: data.title,
        totalAmount,
        details: data.details,
        status: 10,
      },
    });
  }

  async auditReimbursement(id: number, approved: boolean) {
    const r = await this.prisma.oaReimbursement.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('报销单不存在');
    return this.prisma.oaReimbursement.update({
      where: { id },
      data: { status: approved ? 20 : 30, auditTime: new Date() },
    });
  }

  async payReimbursement(id: number) {
    const r = await this.prisma.oaReimbursement.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('报销单不存在');
    if (r.status !== 20) {
      throw new BadRequestException('仅审批通过的报销单可打款');
    }
    return this.prisma.oaReimbursement.update({
      where: { id },
      data: { status: 40, payTime: new Date() },
    });
  }

  async findOfficialDocs(direction?: number) {
    return this.prisma.oaOfficialDoc.findMany({
      where: direction ? { direction } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createOfficialDoc(userId: number, data: any) {
    return this.prisma.oaOfficialDoc.create({
      data: {
        docNo: data.docNo || this.genNo('GW'),
        direction: data.direction ?? 1,
        title: data.title,
        urgency: data.urgency ?? 1,
        content: data.content,
        status: 0,
        creatorId: userId,
      },
    });
  }

  async handleOfficialDoc(id: number) {
    const doc = await this.prisma.oaOfficialDoc.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('公文不存在');
    return this.prisma.oaOfficialDoc.update({
      where: { id },
      data: { status: 1, handleAt: new Date() },
    });
  }

  async getStatisticsSummary() {
    const [
      announcementCount,
      bookingCount,
      pendingVehicleApplies,
      pendingSealApplies,
      pendingReimbursements,
    ] = await Promise.all([
      this.prisma.oaAnnouncement.count({ where: { status: 1 } }),
      this.prisma.oaMeetingRoomBooking.count({ where: { status: 1 } }),
      this.prisma.oaVehicleApply.count({ where: { status: 10 } }),
      this.prisma.oaSealApply.count({ where: { status: 10 } }),
      this.prisma.oaReimbursement.count({ where: { status: 10 } }),
    ]);

    return {
      announcementCount,
      activeBookingCount: bookingCount,
      pendingVehicleApplies,
      pendingSealApplies,
      pendingReimbursements,
    };
  }
}
