import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

export interface WmsOrderDetailItem {
  itemId: number;
  skuCode?: string;
  quantity: number;
  targetQuantity?: number;
  amount?: number;
  remark?: string;
}

@Injectable()
export class WmsService {
  constructor(private readonly prisma: PrismaService) {}

  private genNo(prefix: string): string {
    return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;
  }

  // ================= Base CRUD =================

  async findWarehouses(query: any) {
    const where: any = {};
    if (query?.warehouseName) where.warehouseName = { contains: query.warehouseName };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'wmsWarehouse', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createWarehouse(data: any) {
    return this.prisma.wmsWarehouse.create({ data });
  }

  async updateWarehouse(id: number, data: any) {
    const wh = await this.prisma.wmsWarehouse.findUnique({ where: { id } });
    if (!wh) throw new NotFoundException('WMS 仓库不存在');
    return this.prisma.wmsWarehouse.update({ where: { id }, data });
  }

  async removeWarehouse(id: number) {
    const wh = await this.prisma.wmsWarehouse.findUnique({ where: { id } });
    if (!wh) throw new NotFoundException('WMS 仓库不存在');
    return this.prisma.wmsWarehouse.delete({ where: { id } });
  }

  async findMerchants(query: any) {
    const where: any = {};
    if (query?.merchantName) where.merchantName = { contains: query.merchantName };
    if (query?.merchantType) where.merchantType = Number(query.merchantType);

    return paginateQuery(this.prisma, 'wmsMerchant', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createMerchant(data: any) {
    return this.prisma.wmsMerchant.create({ data });
  }

  async updateMerchant(id: number, data: any) {
    const m = await this.prisma.wmsMerchant.findUnique({ where: { id } });
    if (!m) throw new NotFoundException('往来单位不存在');
    return this.prisma.wmsMerchant.update({ where: { id }, data });
  }

  async removeMerchant(id: number) {
    const m = await this.prisma.wmsMerchant.findUnique({ where: { id } });
    if (!m) throw new NotFoundException('往来单位不存在');
    return this.prisma.wmsMerchant.delete({ where: { id } });
  }

  async findItemCategories() {
    return this.prisma.wmsItemCategory.findMany({
      orderBy: [{ sort: 'asc' }, { id: 'asc' }],
    });
  }

  async createItemCategory(data: any) {
    return this.prisma.wmsItemCategory.create({ data });
  }

  async updateItemCategory(id: number, data: any) {
    const c = await this.prisma.wmsItemCategory.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('WMS 物料分类不存在');
    return this.prisma.wmsItemCategory.update({ where: { id }, data });
  }

  async removeItemCategory(id: number) {
    const c = await this.prisma.wmsItemCategory.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('WMS 物料分类不存在');
    return this.prisma.wmsItemCategory.delete({ where: { id } });
  }

  async findItems(query: any) {
    const where: any = {};
    if (query?.itemName) where.itemName = { contains: query.itemName };
    if (query?.itemCode) where.itemCode = { contains: query.itemCode };
    if (query?.categoryId) where.categoryId = Number(query.categoryId);

    return paginateQuery(this.prisma, 'wmsItem', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createItem(data: any) {
    return this.prisma.wmsItem.create({ data });
  }

  async updateItem(id: number, data: any) {
    const item = await this.prisma.wmsItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('WMS 货品不存在');
    return this.prisma.wmsItem.update({ where: { id }, data });
  }

  async removeItem(id: number) {
    const item = await this.prisma.wmsItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('WMS 货品不存在');
    return this.prisma.wmsItem.delete({ where: { id } });
  }

  // ================= Inventory & History =================

  async findInventories(query: any) {
    const where: any = {};
    if (query?.warehouseId) where.warehouseId = Number(query.warehouseId);
    if (query?.itemId) where.itemId = Number(query.itemId);

    return paginateQuery(this.prisma, 'wmsInventory', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findInventoryHistories(query: any) {
    const where: any = {};
    if (query?.warehouseId) where.warehouseId = Number(query.warehouseId);
    if (query?.itemId) where.itemId = Number(query.itemId);

    return paginateQuery(this.prisma, 'wmsInventoryHistory', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  private async adjustInventory(
    tx: any,
    opts: {
      orderId: number;
      orderNo: string;
      orderType: string;
      warehouseId: number;
      itemId: number;
      skuCode: string;
      deltaQty: number;
    },
  ) {
    if (!opts.deltaQty) return null;

    let inv = await tx.wmsInventory.findUnique({
      where: {
        warehouseId_itemId_skuCode: {
          warehouseId: opts.warehouseId,
          itemId: opts.itemId,
          skuCode: opts.skuCode,
        },
      },
    });

    if (!inv) {
      if (opts.deltaQty < 0) {
        throw new BadRequestException(
          `仓库(${opts.warehouseId})货品(${opts.itemId})可用库存不足`,
        );
      }
      inv = await tx.wmsInventory.create({
        data: {
          warehouseId: opts.warehouseId,
          itemId: opts.itemId,
          skuCode: opts.skuCode,
          quantity: opts.deltaQty,
        },
      });
    } else {
      const nextQty = inv.quantity + opts.deltaQty;
      if (nextQty < 0) {
        throw new BadRequestException(
          `仓库(${opts.warehouseId})货品(${opts.itemId})可用库存不足，当前库存 ${inv.quantity}`,
        );
      }
      inv = await tx.wmsInventory.update({
        where: { id: inv.id },
        data: { quantity: nextQty },
      });
    }

    await tx.wmsInventoryHistory.create({
      data: {
        orderId: opts.orderId,
        orderNo: opts.orderNo,
        orderType: opts.orderType,
        warehouseId: opts.warehouseId,
        itemId: opts.itemId,
        skuCode: opts.skuCode,
        deltaQty: opts.deltaQty,
        afterQty: inv.quantity,
      },
    });

    return inv;
  }

  // ================= WMS Order Engine =================

  async findOrders(query: any) {
    const where: any = {};
    if (query?.orderNo) where.orderNo = { contains: query.orderNo };
    if (query?.orderType) where.orderType = query.orderType;
    if (query?.warehouseId) where.warehouseId = Number(query.warehouseId);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'wmsOrder', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createOrder(userId: number, data: any) {
    const totalQty = (data.details || []).reduce(
      (s: number, d: any) => s + Number(d.quantity || 0),
      0,
    );
    const totalAmount = (data.details || []).reduce(
      (s: number, d: any) => s + Number(d.amount || 0),
      0,
    );

    return this.prisma.wmsOrder.create({
      data: {
        orderNo: data.orderNo || this.genNo(data.orderType.slice(0, 3)),
        orderType: data.orderType,
        bizType: data.bizType ?? 1,
        merchantId: data.merchantId ?? null,
        warehouseId: data.warehouseId,
        toWarehouseId: data.toWarehouseId ?? null,
        status: 0,
        totalQty,
        totalAmount,
        details: data.details,
        remark: data.remark ?? null,
        creatorId: userId,
      },
    });
  }

  async executeOrder(id: number) {
    const order = await this.prisma.wmsOrder.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('WMS 作业单据不存在');
    if (order.status !== 0) {
      throw new BadRequestException('仅待执行状态的单据支持执行过账');
    }

    const details = (Array.isArray(order.details)
      ? order.details
      : []) as unknown as WmsOrderDetailItem[];

    return this.prisma.$transaction(async (tx) => {
      for (const line of details) {
        const skuCode = line.skuCode || '';
        if (order.orderType === 'RECEIPT') {
          await this.adjustInventory(tx, {
            orderId: order.id,
            orderNo: order.orderNo,
            orderType: order.orderType,
            warehouseId: order.warehouseId,
            itemId: line.itemId,
            skuCode,
            deltaQty: Math.abs(line.quantity),
          });
        } else if (order.orderType === 'SHIPMENT') {
          await this.adjustInventory(tx, {
            orderId: order.id,
            orderNo: order.orderNo,
            orderType: order.orderType,
            warehouseId: order.warehouseId,
            itemId: line.itemId,
            skuCode,
            deltaQty: -Math.abs(line.quantity),
          });
        } else if (order.orderType === 'MOVEMENT') {
          if (!order.toWarehouseId) {
            throw new BadRequestException('移库单必须指定目标仓库 toWarehouseId');
          }
          await this.adjustInventory(tx, {
            orderId: order.id,
            orderNo: order.orderNo,
            orderType: order.orderType,
            warehouseId: order.warehouseId,
            itemId: line.itemId,
            skuCode,
            deltaQty: -Math.abs(line.quantity),
          });
          await this.adjustInventory(tx, {
            orderId: order.id,
            orderNo: order.orderNo,
            orderType: order.orderType,
            warehouseId: order.toWarehouseId,
            itemId: line.itemId,
            skuCode,
            deltaQty: Math.abs(line.quantity),
          });
        } else if (order.orderType === 'CHECK') {
          const existingInv = await tx.wmsInventory.findUnique({
            where: {
              warehouseId_itemId_skuCode: {
                warehouseId: order.warehouseId,
                itemId: line.itemId,
                skuCode,
              },
            },
          });
          const currentQty = existingInv?.quantity ?? 0;
          const targetQty = line.targetQuantity ?? line.quantity;
          const diff = targetQty - currentQty;
          await this.adjustInventory(tx, {
            orderId: order.id,
            orderNo: order.orderNo,
            orderType: order.orderType,
            warehouseId: order.warehouseId,
            itemId: line.itemId,
            skuCode,
            deltaQty: diff,
          });
        }
      }

      return tx.wmsOrder.update({
        where: { id },
        data: { status: 1 },
      });
    });
  }

  async voidOrder(id: number) {
    const order = await this.prisma.wmsOrder.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('WMS 作业单据不存在');
    if (order.status !== 0) {
      throw new BadRequestException('仅待执行单据支持作废');
    }
    return this.prisma.wmsOrder.update({
      where: { id },
      data: { status: -1 },
    });
  }

  async getStatisticsSummary() {
    const [warehouseCount, itemCount, invAgg, receiptCount, shipmentCount] =
      await Promise.all([
        this.prisma.wmsWarehouse.count(),
        this.prisma.wmsItem.count(),
        this.prisma.wmsInventory.aggregate({ _sum: { quantity: true } }),
        this.prisma.wmsOrder.count({
          where: { orderType: 'RECEIPT', status: 1 },
        }),
        this.prisma.wmsOrder.count({
          where: { orderType: 'SHIPMENT', status: 1 },
        }),
      ]);

    return {
      warehouseCount,
      itemCount,
      totalInventoryQty: invAgg._sum.quantity ?? 0,
      completedReceiptOrders: receiptCount,
      completedShipmentOrders: shipmentCount,
    };
  }
}
