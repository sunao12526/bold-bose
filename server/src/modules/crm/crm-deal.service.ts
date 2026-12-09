import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class CrmDealService {
  constructor(private readonly prisma: PrismaService) {}

  private genNo(prefix: string): string {
    return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;
  }

  // ================= Business =================

  async findBusinesses(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.customerId) where.customerId = Number(query.customerId);
    if (query?.endStatus) where.endStatus = Number(query.endStatus);

    return paginateQuery(this.prisma, 'crmBusiness', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneBusiness(id: number) {
    const biz = await this.prisma.crmBusiness.findUnique({ where: { id } });
    if (!biz) throw new NotFoundException('商机不存在');
    return biz;
  }

  async createBusiness(userId: number, data: any) {
    return this.prisma.crmBusiness.create({
      data: {
        name: data.name,
        customerId: data.customerId,
        statusTypeId: data.statusTypeId ?? null,
        statusId: data.statusId ?? 1,
        contactNextTime: data.contactNextTime ? new Date(data.contactNextTime) : null,
        dealTime: data.dealTime ? new Date(data.dealTime) : null,
        totalProductPrice: data.totalProductPrice ?? 0,
        discountPercent: data.discountPercent ?? 0,
        totalPrice: data.totalPrice ?? 0,
        ownerUserId: userId,
        products: data.products ?? [],
        remark: data.remark ?? null,
      },
    });
  }

  async updateBusiness(id: number, data: any) {
    await this.findOneBusiness(id);
    const updateData: any = { ...data };
    if (data.contactNextTime !== undefined) {
      updateData.contactNextTime = data.contactNextTime
        ? new Date(data.contactNextTime)
        : null;
    }
    if (data.dealTime !== undefined) {
      updateData.dealTime = data.dealTime ? new Date(data.dealTime) : null;
    }
    return this.prisma.crmBusiness.update({ where: { id }, data: updateData });
  }

  async updateBusinessStatus(
    id: number,
    data: { statusId?: number; endStatus?: number; endRemark?: string },
  ) {
    const biz = await this.findOneBusiness(id);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.crmBusiness.update({
        where: { id },
        data: {
          ...(data.statusId !== undefined ? { statusId: data.statusId } : {}),
          ...(data.endStatus !== undefined ? { endStatus: data.endStatus } : {}),
          ...(data.endRemark !== undefined ? { endRemark: data.endRemark } : {}),
        },
      });
      if (data.endStatus === 1) {
        await tx.crmCustomer.updateMany({
          where: { id: biz.customerId },
          data: { dealStatus: true },
        });
      }
      return updated;
    });
  }

  async removeBusiness(id: number) {
    await this.findOneBusiness(id);
    return this.prisma.crmBusiness.delete({ where: { id } });
  }

  // ================= Contract =================

  async findContracts(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.no) where.no = { contains: query.no };
    if (query?.customerId) where.customerId = Number(query.customerId);
    if (query?.auditStatus !== undefined && query?.auditStatus !== '') {
      where.auditStatus = Number(query.auditStatus);
    }

    return paginateQuery(this.prisma, 'crmContract', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneContract(id: number) {
    const contract = await this.prisma.crmContract.findUnique({ where: { id } });
    if (!contract) throw new NotFoundException('合同不存在');
    return contract;
  }

  async createContract(userId: number, data: any) {
    const no = data.no || this.genNo('HT');
    return this.prisma.crmContract.create({
      data: {
        name: data.name,
        no,
        customerId: data.customerId,
        businessId: data.businessId ?? null,
        orderDate: new Date(data.orderDate),
        startTime: data.startTime ? new Date(data.startTime) : null,
        endTime: data.endTime ? new Date(data.endTime) : null,
        totalProductPrice: data.totalProductPrice ?? 0,
        discountPercent: data.discountPercent ?? 0,
        totalPrice: data.totalPrice ?? 0,
        contactId: data.contactId ?? null,
        signUserId: data.signUserId ?? userId,
        ownerUserId: userId,
        auditStatus: 10,
        products: data.products ?? [],
        remark: data.remark ?? null,
      },
    });
  }

  async updateContract(id: number, data: any) {
    const contract = await this.findOneContract(id);
    if (contract.auditStatus === 20) {
      throw new BadRequestException('已审批通过的合同不允许修改');
    }
    const updateData: any = { ...data };
    if (data.orderDate) updateData.orderDate = new Date(data.orderDate);
    if (data.startTime !== undefined) {
      updateData.startTime = data.startTime ? new Date(data.startTime) : null;
    }
    if (data.endTime !== undefined) {
      updateData.endTime = data.endTime ? new Date(data.endTime) : null;
    }
    return this.prisma.crmContract.update({ where: { id }, data: updateData });
  }

  async auditContract(id: number, approved: boolean) {
    const contract = await this.findOneContract(id);
    if (contract.auditStatus === 20) {
      throw new BadRequestException('该合同已审批通过');
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.crmContract.update({
        where: { id },
        data: { auditStatus: approved ? 20 : 30 },
      });
      if (approved) {
        await tx.crmCustomer.updateMany({
          where: { id: contract.customerId },
          data: { dealStatus: true },
        });
      }
      return updated;
    });
  }

  async removeContract(id: number) {
    const contract = await this.findOneContract(id);
    if (contract.auditStatus === 20) {
      throw new BadRequestException('已审批通过的合同不允许删除');
    }
    return this.prisma.crmContract.delete({ where: { id } });
  }

  // ================= Receivable Plan & Receivable =================

  async findReceivablePlans(query: any) {
    const where: any = {};
    if (query?.customerId) where.customerId = Number(query.customerId);
    if (query?.contractId) where.contractId = Number(query.contractId);

    return paginateQuery(this.prisma, 'crmReceivablePlan', query || {}, {
      where,
      orderBy: { period: 'asc' },
    });
  }

  async createReceivablePlan(userId: number, data: any) {
    const returnTime = new Date(data.returnTime);
    const remindDays = data.remindDays ?? 0;
    const remindTime =
      remindDays > 0
        ? new Date(returnTime.getTime() - remindDays * 24 * 3600 * 1000)
        : null;

    return this.prisma.crmReceivablePlan.create({
      data: {
        period: data.period ?? 1,
        price: data.price,
        returnTime,
        returnType: data.returnType ?? 1,
        remindDays,
        remindTime,
        customerId: data.customerId,
        contractId: data.contractId,
        ownerUserId: userId,
        remark: data.remark ?? null,
      },
    });
  }

  async updateReceivablePlan(id: number, data: any) {
    const plan = await this.prisma.crmReceivablePlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException('回款计划不存在');
    const updateData: any = { ...data };
    if (data.returnTime) updateData.returnTime = new Date(data.returnTime);
    return this.prisma.crmReceivablePlan.update({ where: { id }, data: updateData });
  }

  async removeReceivablePlan(id: number) {
    const plan = await this.prisma.crmReceivablePlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException('回款计划不存在');
    return this.prisma.crmReceivablePlan.delete({ where: { id } });
  }

  async findReceivables(query: any) {
    const where: any = {};
    if (query?.no) where.no = { contains: query.no };
    if (query?.customerId) where.customerId = Number(query.customerId);
    if (query?.contractId) where.contractId = Number(query.contractId);
    if (query?.auditStatus !== undefined && query?.auditStatus !== '') {
      where.auditStatus = Number(query.auditStatus);
    }

    return paginateQuery(this.prisma, 'crmReceivable', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createReceivable(userId: number, data: any) {
    return this.prisma.crmReceivable.create({
      data: {
        no: data.no || this.genNo('HK'),
        planId: data.planId ?? null,
        customerId: data.customerId,
        contractId: data.contractId,
        ownerUserId: userId,
        returnTime: new Date(data.returnTime),
        returnType: data.returnType ?? 1,
        price: data.price,
        auditStatus: 10,
        remark: data.remark ?? null,
      },
    });
  }

  async auditReceivable(id: number, approved: boolean) {
    const receivable = await this.prisma.crmReceivable.findUnique({ where: { id } });
    if (!receivable) throw new NotFoundException('回款记录不存在');
    if (receivable.auditStatus === 20) {
      throw new BadRequestException('该回款记录已审批通过');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.crmReceivable.update({
        where: { id },
        data: { auditStatus: approved ? 20 : 30 },
      });
      if (approved && receivable.planId) {
        await tx.crmReceivablePlan.updateMany({
          where: { id: receivable.planId },
          data: { receivableId: receivable.id },
        });
      }
      return updated;
    });
  }

  async removeReceivable(id: number) {
    const rec = await this.prisma.crmReceivable.findUnique({ where: { id } });
    if (!rec) throw new NotFoundException('回款记录不存在');
    return this.prisma.crmReceivable.delete({ where: { id } });
  }

  // ================= CRM Statistics =================

  async getStatisticsSummary() {
    const [
      clueTotal,
      clueTransformed,
      customerTotal,
      poolCustomerTotal,
      dealCustomerTotal,
      businessTotal,
      wonBusinessTotal,
      contractAgg,
      receivableAgg,
    ] = await Promise.all([
      this.prisma.crmClue.count(),
      this.prisma.crmClue.count({ where: { transformStatus: true } }),
      this.prisma.crmCustomer.count(),
      this.prisma.crmCustomer.count({ where: { ownerUserId: null } }),
      this.prisma.crmCustomer.count({ where: { dealStatus: true } }),
      this.prisma.crmBusiness.count(),
      this.prisma.crmBusiness.count({ where: { endStatus: 1 } }),
      this.prisma.crmContract.aggregate({
        where: { auditStatus: 20 },
        _sum: { totalPrice: true },
        _count: true,
      }),
      this.prisma.crmReceivable.aggregate({
        where: { auditStatus: 20 },
        _sum: { price: true },
        _count: true,
      }),
    ]);

    return {
      clueTotal,
      clueTransformed,
      clueTransformRate:
        clueTotal > 0 ? Number((clueTransformed / clueTotal).toFixed(4)) : 0,
      customerTotal,
      poolCustomerTotal,
      dealCustomerTotal,
      businessTotal,
      wonBusinessTotal,
      contractCount: contractAgg._count,
      contractTotalPrice: contractAgg._sum.totalPrice ?? 0,
      receivableCount: receivableAgg._count,
      receivableTotalPrice: receivableAgg._sum.price ?? 0,
    };
  }
}
