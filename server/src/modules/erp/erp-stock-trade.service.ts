import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

export interface ErpOrderItemPayload {
  productId: number;
  warehouseId: number;
  toWarehouseId?: number;
  count: number;
  productPrice?: number;
  totalPrice?: number;
  remark?: string;
}

const INBOUND_TYPES = new Set(['PURCHASE_IN', 'SALE_RETURN', 'STOCK_IN']);
const OUTBOUND_TYPES = new Set(['PURCHASE_RETURN', 'SALE_OUT', 'STOCK_OUT']);

@Injectable()
export class ErpStockTradeService {
  constructor(private readonly prisma: PrismaService) {}

  private genNo(prefix: string): string {
    return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;
  }

  // ================= Stock Engine =================

  async findStocks(query: any) {
    const where: any = {};
    if (query?.productId) where.productId = Number(query.productId);
    if (query?.warehouseId) where.warehouseId = Number(query.warehouseId);

    return paginateQuery(this.prisma, 'erpStock', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findStockRecords(query: any) {
    const where: any = {};
    if (query?.productId) where.productId = Number(query.productId);
    if (query?.warehouseId) where.warehouseId = Number(query.warehouseId);
    if (query?.bizType) where.bizType = query.bizType;

    return paginateQuery(this.prisma, 'erpStockRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async adjustStock(
    tx: any,
    opts: {
      productId: number;
      warehouseId: number;
      deltaCount: number;
      bizType: string;
      bizId: number;
      bizNo: string;
    },
  ) {
    if (!opts.deltaCount) return null;

    let stock = await tx.erpStock.findUnique({
      where: {
        productId_warehouseId: {
          productId: opts.productId,
          warehouseId: opts.warehouseId,
        },
      },
    });

    if (!stock) {
      if (opts.deltaCount < 0) {
        throw new BadRequestException(
          `仓库(${opts.warehouseId})商品(${opts.productId})库存不足`,
        );
      }
      stock = await tx.erpStock.create({
        data: {
          productId: opts.productId,
          warehouseId: opts.warehouseId,
          count: opts.deltaCount,
        },
      });
    } else {
      const nextCount = stock.count + opts.deltaCount;
      if (nextCount < 0) {
        throw new BadRequestException(
          `仓库(${opts.warehouseId})商品(${opts.productId})库存不足，当前库存 ${stock.count}`,
        );
      }
      stock = await tx.erpStock.update({
        where: { id: stock.id },
        data: { count: nextCount },
      });
    }

    await tx.erpStockRecord.create({
      data: {
        productId: opts.productId,
        warehouseId: opts.warehouseId,
        count: opts.deltaCount,
        totalCount: stock.count,
        bizType: opts.bizType,
        bizId: opts.bizId,
        bizNo: opts.bizNo,
      },
    });

    return stock;
  }

  // ================= Trade Order (Purchase / Sale / Stock) =================

  async findTradeOrders(query: any) {
    const where: any = {};
    if (query?.no) where.no = { contains: query.no };
    if (query?.type) where.type = query.type;
    if (query?.partnerId) where.partnerId = Number(query.partnerId);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'erpTradeOrder', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneTradeOrder(id: number) {
    const order = await this.prisma.erpTradeOrder.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('ERP 业务单据不存在');
    return order;
  }

  private computeOrderTotals(items: ErpOrderItemPayload[], otherPrice = 0) {
    let totalCount = 0;
    let itemsPrice = 0;
    const normalizedItems = items.map((item) => {
      const unitPrice = item.productPrice ?? 0;
      const lineTotal =
        item.totalPrice !== undefined
          ? item.totalPrice
          : Math.abs(item.count) * unitPrice;
      totalCount += Math.abs(item.count);
      itemsPrice += lineTotal;
      return { ...item, productPrice: unitPrice, totalPrice: lineTotal };
    });

    return {
      normalizedItems,
      totalCount,
      totalPrice: itemsPrice + (otherPrice || 0),
    };
  }

  async createTradeOrder(userId: number, data: any) {
    const { normalizedItems, totalCount, totalPrice } = this.computeOrderTotals(
      data.items,
      data.otherPrice,
    );

    return this.prisma.erpTradeOrder.create({
      data: {
        no: data.no || this.genNo(data.type.slice(0, 4)),
        type: data.type,
        status: 10,
        partnerId: data.partnerId ?? null,
        accountId: data.accountId ?? null,
        orderTime: new Date(data.orderTime),
        totalCount,
        totalPrice,
        otherPrice: data.otherPrice ?? 0,
        items: normalizedItems,
        remark: data.remark ?? null,
        creatorId: userId,
      },
    });
  }

  async updateTradeOrder(id: number, data: any) {
    const order = await this.findOneTradeOrder(id);
    if (order.status === 20) {
      throw new BadRequestException('已审核的单据不允许修改，请先反审核');
    }

    const updateData: any = { ...data };
    if (data.orderTime) updateData.orderTime = new Date(data.orderTime);
    if (data.items) {
      const totals = this.computeOrderTotals(
        data.items,
        data.otherPrice ?? order.otherPrice,
      );
      updateData.items = totals.normalizedItems;
      updateData.totalCount = totals.totalCount;
      updateData.totalPrice = totals.totalPrice;
    }

    return this.prisma.erpTradeOrder.update({ where: { id }, data: updateData });
  }

  async updateTradeOrderStatus(id: number, targetStatus: number) {
    const order = await this.findOneTradeOrder(id);
    if (order.status === targetStatus) {
      throw new BadRequestException('单据已处于目标状态');
    }

    const direction = targetStatus === 20 ? 1 : -1;
    const items = (Array.isArray(order.items)
      ? order.items
      : []) as unknown as ErpOrderItemPayload[];

    return this.prisma.$transaction(async (tx) => {
      const bizType =
        targetStatus === 20 ? order.type : `${order.type}_REVERSE`;

      for (const item of items) {
        if (INBOUND_TYPES.has(order.type)) {
          await this.adjustStock(tx, {
            productId: item.productId,
            warehouseId: item.warehouseId,
            deltaCount: direction * Math.abs(item.count),
            bizType,
            bizId: order.id,
            bizNo: order.no,
          });
        } else if (OUTBOUND_TYPES.has(order.type)) {
          await this.adjustStock(tx, {
            productId: item.productId,
            warehouseId: item.warehouseId,
            deltaCount: -direction * Math.abs(item.count),
            bizType,
            bizId: order.id,
            bizNo: order.no,
          });
        } else if (order.type === 'STOCK_MOVE') {
          if (!item.toWarehouseId) {
            throw new BadRequestException('调拨单必须指定目标仓库 toWarehouseId');
          }
          await this.adjustStock(tx, {
            productId: item.productId,
            warehouseId: item.warehouseId,
            deltaCount: -direction * Math.abs(item.count),
            bizType: `${bizType}_OUT`,
            bizId: order.id,
            bizNo: order.no,
          });
          await this.adjustStock(tx, {
            productId: item.productId,
            warehouseId: item.toWarehouseId,
            deltaCount: direction * Math.abs(item.count),
            bizType: `${bizType}_IN`,
            bizId: order.id,
            bizNo: order.no,
          });
        } else if (order.type === 'STOCK_CHECK') {
          await this.adjustStock(tx, {
            productId: item.productId,
            warehouseId: item.warehouseId,
            deltaCount: direction * item.count,
            bizType,
            bizId: order.id,
            bizNo: order.no,
          });
        }
      }

      return tx.erpTradeOrder.update({
        where: { id },
        data: { status: targetStatus },
      });
    });
  }

  async removeTradeOrder(id: number) {
    const order = await this.findOneTradeOrder(id);
    if (order.status === 20) {
      throw new BadRequestException('已审核的单据不允许删除');
    }
    return this.prisma.erpTradeOrder.delete({ where: { id } });
  }

  // ================= Finance Order (Receipt / Payment) =================

  async findFinanceOrders(query: any) {
    const where: any = {};
    if (query?.no) where.no = { contains: query.no };
    if (query?.type) where.type = query.type;
    if (query?.partnerId) where.partnerId = Number(query.partnerId);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'erpFinanceOrder', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createFinanceOrder(userId: number, data: any) {
    const totalPrice = (data.items || []).reduce(
      (sum: number, item: any) => sum + Number(item.price || 0),
      0,
    );

    return this.prisma.erpFinanceOrder.create({
      data: {
        no: data.no || this.genNo(data.type === 'RECEIPT' ? 'SK' : 'FK'),
        type: data.type,
        status: 10,
        partnerId: data.partnerId,
        accountId: data.accountId,
        financeTime: new Date(data.financeTime),
        totalPrice,
        items: data.items,
        remark: data.remark ?? null,
        creatorId: userId,
      },
    });
  }

  async updateFinanceOrderStatus(id: number, targetStatus: number) {
    const existing = await this.prisma.erpFinanceOrder.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('财务单据不存在');
    return this.prisma.erpFinanceOrder.update({
      where: { id },
      data: { status: targetStatus },
    });
  }

  async removeFinanceOrder(id: number) {
    const existing = await this.prisma.erpFinanceOrder.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('财务单据不存在');
    if (existing.status === 20) {
      throw new BadRequestException('已审核财务单据不可删除');
    }
    return this.prisma.erpFinanceOrder.delete({ where: { id } });
  }

  // ================= Statistics =================

  async getStatisticsSummary() {
    const [
      purchaseAgg,
      saleAgg,
      stockAgg,
      receiptAgg,
      paymentAgg,
    ] = await Promise.all([
      this.prisma.erpTradeOrder.aggregate({
        where: { type: 'PURCHASE_IN', status: 20 },
        _sum: { totalPrice: true },
        _count: true,
      }),
      this.prisma.erpTradeOrder.aggregate({
        where: { type: 'SALE_OUT', status: 20 },
        _sum: { totalPrice: true },
        _count: true,
      }),
      this.prisma.erpStock.aggregate({
        _sum: { count: true },
      }),
      this.prisma.erpFinanceOrder.aggregate({
        where: { type: 'RECEIPT', status: 20 },
        _sum: { totalPrice: true },
      }),
      this.prisma.erpFinanceOrder.aggregate({
        where: { type: 'PAYMENT', status: 20 },
        _sum: { totalPrice: true },
      }),
    ]);

    return {
      purchaseInCount: purchaseAgg._count,
      purchaseInTotalPrice: purchaseAgg._sum.totalPrice ?? 0,
      saleOutCount: saleAgg._count,
      saleOutTotalPrice: saleAgg._sum.totalPrice ?? 0,
      totalStockCount: stockAgg._sum.count ?? 0,
      receiptTotalPrice: receiptAgg._sum.totalPrice ?? 0,
      paymentTotalPrice: paymentAgg._sum.totalPrice ?? 0,
    };
  }
}
