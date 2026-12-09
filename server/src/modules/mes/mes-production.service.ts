import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';
import { SseService } from '../../shared/sse/sse.service';

@Injectable()
export class MesProductionService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly sseService?: SseService,
  ) {}

  private genNo(prefix: string): string {
    return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;
  }

  // ================= WorkOrder & Feedback =================

  async findWorkOrders(query: any) {
    const where: any = {};
    if (query?.code) where.code = { contains: query.code };
    if (query?.name) where.name = { contains: query.name };
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'mesWorkOrder', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createWorkOrder(userId: number, data: any) {
    return this.prisma.mesWorkOrder.create({
      data: {
        code: data.code || this.genNo('WO'),
        name: data.name,
        productItemId: data.productItemId,
        workshopId: data.workshopId ?? null,
        quantity: data.quantity,
        requestDate: data.requestDate ? new Date(data.requestDate) : null,
        status: 10,
        remark: data.remark ?? null,
        creatorId: userId,
      },
    });
  }

  async confirmWorkOrder(id: number) {
    const wo = await this.prisma.mesWorkOrder.findUnique({ where: { id } });
    if (!wo) throw new NotFoundException('生产工单不存在');
    if (wo.status !== 10) {
      throw new BadRequestException('仅草稿状态的工单可确认投产');
    }
    return this.prisma.mesWorkOrder.update({
      where: { id },
      data: { status: 20 },
    });
  }

  async cancelWorkOrder(id: number) {
    const wo = await this.prisma.mesWorkOrder.findUnique({ where: { id } });
    if (!wo) throw new NotFoundException('生产工单不存在');
    if (wo.status === 30) {
      throw new BadRequestException('已完工工单不能取消');
    }
    return this.prisma.mesWorkOrder.update({
      where: { id },
      data: { status: 40 },
    });
  }

  async findFeedbacks(workOrderId?: number) {
    return this.prisma.mesFeedback.findMany({
      where: workOrderId ? { workOrderId } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createFeedback(userId: number, data: any) {
    const wo = await this.prisma.mesWorkOrder.findUnique({
      where: { id: data.workOrderId },
    });
    if (!wo) throw new NotFoundException('关联生产工单不存在');
    if (wo.status !== 20) {
      throw new BadRequestException('仅生产中工单允许报工');
    }
    if (data.qualifiedQty + (data.defectQty ?? 0) > data.quantity) {
      throw new BadRequestException('合格数与不良数之和不能超过本次报工总数');
    }

    return this.prisma.mesFeedback.create({
      data: {
        workOrderId: wo.id,
        workstationId: data.workstationId ?? null,
        userId,
        quantity: data.quantity,
        qualifiedQty: data.qualifiedQty,
        defectQty: data.defectQty ?? 0,
        status: 10,
        remark: data.remark ?? null,
      },
    });
  }

  async approveFeedback(id: number) {
    const fb = await this.prisma.mesFeedback.findUnique({ where: { id } });
    if (!fb) throw new NotFoundException('报工单不存在');
    if (fb.status !== 10) {
      throw new BadRequestException('该报工单已审批');
    }

    const wo = await this.prisma.mesWorkOrder.findUnique({
      where: { id: fb.workOrderId },
    });
    if (!wo) throw new NotFoundException('关联生产工单不存在');

    return this.prisma.$transaction(async (tx) => {
      const updatedFb = await tx.mesFeedback.update({
        where: { id },
        data: { status: 20 },
      });

      const nextProduced = wo.producedQuantity + fb.quantity;
      const nextQualified = wo.qualifiedQuantity + fb.qualifiedQty;
      const nextDefect = wo.defectQuantity + fb.defectQty;
      const completed = nextQualified >= wo.quantity;

      const updatedWo = await tx.mesWorkOrder.update({
        where: { id: wo.id },
        data: {
          producedQuantity: nextProduced,
          qualifiedQuantity: nextQualified,
          defectQuantity: nextDefect,
          ...(completed ? { status: 30 } : {}),
        },
      });

      return { feedback: updatedFb, workOrder: updatedWo };
    });
  }

  // ================= QC Record =================

  async findQcRecords(query: any) {
    const where: any = {};
    if (query?.qcType) where.qcType = query.qcType;
    if (query?.workOrderId) where.workOrderId = Number(query.workOrderId);

    return paginateQuery(this.prisma, 'mesQcRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createQcRecord(userId: number, data: any) {
    const defectQty = data.defectQty ?? 0;
    if (data.qualifiedQty + defectQty > data.checkQty) {
      throw new BadRequestException('合格数与不合格数之和不能大于检验总数');
    }

    const passRate = Number((data.qualifiedQty / data.checkQty).toFixed(4));
    const result = defectQty === 0 ? 1 : 2;

    return this.prisma.mesQcRecord.create({
      data: {
        code: data.code || this.genNo('QC'),
        qcType: data.qcType,
        workOrderId: data.workOrderId ?? null,
        itemId: data.itemId,
        checkQty: data.checkQty,
        qualifiedQty: data.qualifiedQty,
        defectQty,
        passRate,
        result,
        inspectorId: userId,
        remark: data.remark ?? null,
      },
    });
  }

  // ================= Andon & Machinery Repair =================

  async findAndons(status?: number) {
    return this.prisma.mesAndonRecord.findMany({
      where: status !== undefined ? { status } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createAndon(userId: number, data: any) {
    const andon = await this.prisma.mesAndonRecord.create({
      data: {
        workstationId: data.workstationId,
        workOrderId: data.workOrderId ?? null,
        reason: data.reason,
        level: data.level ?? 2,
        status: 0,
        reporterId: userId,
      },
    });

    this.sseService?.broadcast('mes_andon', andon, 2);
    return andon;
  }

  async handleAndon(userId: number, id: number, handleRemark: string) {
    const andon = await this.prisma.mesAndonRecord.findUnique({ where: { id } });
    if (!andon) throw new NotFoundException('安灯异常记录不存在');
    return this.prisma.mesAndonRecord.update({
      where: { id },
      data: {
        status: 1,
        handlerId: userId,
        handleRemark,
        handleTime: new Date(),
      },
    });
  }

  async findRepairs() {
    return this.prisma.mesDvRepair.findMany({ orderBy: { id: 'desc' } });
  }

  async createRepair(userId: number, data: any) {
    const mac = await this.prisma.mesMachinery.findUnique({
      where: { id: data.machineryId },
    });
    if (!mac) throw new NotFoundException('设备不存在');

    return this.prisma.$transaction(async (tx) => {
      await tx.mesMachinery.update({
        where: { id: mac.id },
        data: { status: 3 }, // 维修中
      });
      return tx.mesDvRepair.create({
        data: {
          code: data.code || this.genNo('WX'),
          machineryId: mac.id,
          faultDesc: data.faultDesc,
          status: 10,
          reporterId: userId,
        },
      });
    });
  }

  async finishRepair(id: number, result: string) {
    const repair = await this.prisma.mesDvRepair.findUnique({ where: { id } });
    if (!repair) throw new NotFoundException('设备维修单不存在');
    if (repair.status === 20) {
      throw new BadRequestException('该维修单已完结');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.mesMachinery.updateMany({
        where: { id: repair.machineryId },
        data: { status: 1 }, // 恢复正常
      });
      return tx.mesDvRepair.update({
        where: { id },
        data: {
          status: 20,
          finishTime: new Date(),
          result,
        },
      });
    });
  }

  async getStatisticsSummary() {
    const [
      workOrderTotal,
      producingOrderCount,
      completedOrderCount,
      machineryTotal,
      pendingAndonCount,
      qcTotal,
      qcPassCount,
    ] = await Promise.all([
      this.prisma.mesWorkOrder.count(),
      this.prisma.mesWorkOrder.count({ where: { status: 20 } }),
      this.prisma.mesWorkOrder.count({ where: { status: 30 } }),
      this.prisma.mesMachinery.count(),
      this.prisma.mesAndonRecord.count({ where: { status: 0 } }),
      this.prisma.mesQcRecord.count(),
      this.prisma.mesQcRecord.count({ where: { result: 1 } }),
    ]);

    return {
      workOrderTotal,
      producingOrderCount,
      completedOrderCount,
      machineryTotal,
      pendingAndonCount,
      qcTotal,
      qcPassRate: qcTotal > 0 ? Number((qcPassCount / qcTotal).toFixed(4)) : 1,
    };
  }
}
