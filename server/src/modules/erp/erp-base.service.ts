import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class ErpBaseService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Product Category & Unit & Product =================

  async findCategories() {
    return this.prisma.erpProductCategory.findMany({
      orderBy: [{ sort: 'asc' }, { id: 'asc' }],
    });
  }

  async createCategory(data: any) {
    return this.prisma.erpProductCategory.create({
      data: {
        parentId: data.parentId ?? 0,
        name: data.name,
        code: data.code,
        sort: data.sort ?? 0,
        status: data.status ?? CommonStatus.ENABLE,
      },
    });
  }

  async updateCategory(id: number, data: any) {
    const existing = await this.prisma.erpProductCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 产品分类不存在');
    return this.prisma.erpProductCategory.update({ where: { id }, data });
  }

  async removeCategory(id: number) {
    const existing = await this.prisma.erpProductCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 产品分类不存在');
    return this.prisma.erpProductCategory.delete({ where: { id } });
  }

  async findUnits() {
    return this.prisma.erpProductUnit.findMany({ orderBy: { id: 'asc' } });
  }

  async createUnit(data: any) {
    return this.prisma.erpProductUnit.create({
      data: { name: data.name, status: data.status ?? CommonStatus.ENABLE },
    });
  }

  async updateUnit(id: number, data: any) {
    const existing = await this.prisma.erpProductUnit.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 计量单位不存在');
    return this.prisma.erpProductUnit.update({ where: { id }, data });
  }

  async removeUnit(id: number) {
    const existing = await this.prisma.erpProductUnit.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 计量单位不存在');
    return this.prisma.erpProductUnit.delete({ where: { id } });
  }

  async findProducts(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.barCode) where.barCode = { contains: query.barCode };
    if (query?.categoryId) where.categoryId = Number(query.categoryId);

    return paginateQuery(this.prisma, 'erpProduct', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findSimpleProducts() {
    return this.prisma.erpProduct.findMany({
      where: { status: CommonStatus.ENABLE },
      select: { id: true, name: true, barCode: true, purchasePrice: true, salePrice: true },
      orderBy: { id: 'desc' },
    });
  }

  async createProduct(data: any) {
    const dup = await this.prisma.erpProduct.findUnique({
      where: { barCode: data.barCode },
    });
    if (dup) throw new BadRequestException(`产品条码 [${data.barCode}] 已存在`);

    return this.prisma.erpProduct.create({
      data: {
        name: data.name,
        barCode: data.barCode,
        categoryId: data.categoryId,
        unitId: data.unitId,
        status: data.status ?? CommonStatus.ENABLE,
        standard: data.standard ?? null,
        remark: data.remark ?? null,
        expiryDay: data.expiryDay ?? null,
        weight: data.weight ?? null,
        purchasePrice: data.purchasePrice ?? 0,
        salePrice: data.salePrice ?? 0,
        minPrice: data.minPrice ?? 0,
      },
    });
  }

  async updateProduct(id: number, data: any) {
    const existing = await this.prisma.erpProduct.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 产品不存在');
    return this.prisma.erpProduct.update({ where: { id }, data });
  }

  async removeProduct(id: number) {
    const existing = await this.prisma.erpProduct.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 产品不存在');
    return this.prisma.erpProduct.delete({ where: { id } });
  }

  // ================= Warehouse =================

  async findWarehouses(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'erpWarehouse', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async findSimpleWarehouses() {
    return this.prisma.erpWarehouse.findMany({
      where: { status: CommonStatus.ENABLE },
      select: { id: true, name: true, defaultStatus: true },
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async createWarehouse(data: any) {
    return this.prisma.$transaction(async (tx) => {
      if (data.defaultStatus) {
        await tx.erpWarehouse.updateMany({
          where: { defaultStatus: true },
          data: { defaultStatus: false },
        });
      }
      return tx.erpWarehouse.create({
        data: {
          name: data.name,
          address: data.address ?? null,
          sort: data.sort ?? 0,
          remark: data.remark ?? null,
          principal: data.principal ?? null,
          warehousePrice: data.warehousePrice ?? 0,
          truckagePrice: data.truckagePrice ?? 0,
          status: data.status ?? CommonStatus.ENABLE,
          defaultStatus: data.defaultStatus ?? false,
        },
      });
    });
  }

  async updateWarehouse(id: number, data: any) {
    const existing = await this.prisma.erpWarehouse.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('仓库不存在');

    return this.prisma.$transaction(async (tx) => {
      if (data.defaultStatus) {
        await tx.erpWarehouse.updateMany({
          where: { id: { not: id }, defaultStatus: true },
          data: { defaultStatus: false },
        });
      }
      return tx.erpWarehouse.update({ where: { id }, data });
    });
  }

  async removeWarehouse(id: number) {
    const existing = await this.prisma.erpWarehouse.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('仓库不存在');
    return this.prisma.erpWarehouse.delete({ where: { id } });
  }

  // ================= Supplier & Customer & Account =================

  async findSuppliers(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.mobile) where.mobile = { contains: query.mobile };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'erpSupplier', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async createSupplier(data: any) {
    return this.prisma.erpSupplier.create({ data });
  }

  async updateSupplier(id: number, data: any) {
    const existing = await this.prisma.erpSupplier.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('供应商不存在');
    return this.prisma.erpSupplier.update({ where: { id }, data });
  }

  async removeSupplier(id: number) {
    const existing = await this.prisma.erpSupplier.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('供应商不存在');
    return this.prisma.erpSupplier.delete({ where: { id } });
  }

  async findCustomers(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.mobile) where.mobile = { contains: query.mobile };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'erpCustomer', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async createCustomer(data: any) {
    return this.prisma.erpCustomer.create({ data });
  }

  async updateCustomer(id: number, data: any) {
    const existing = await this.prisma.erpCustomer.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 客户不存在');
    return this.prisma.erpCustomer.update({ where: { id }, data });
  }

  async removeCustomer(id: number) {
    const existing = await this.prisma.erpCustomer.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('ERP 客户不存在');
    return this.prisma.erpCustomer.delete({ where: { id } });
  }

  async findAccounts(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'erpAccount', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async createAccount(data: any) {
    return this.prisma.$transaction(async (tx) => {
      if (data.defaultStatus) {
        await tx.erpAccount.updateMany({
          where: { defaultStatus: true },
          data: { defaultStatus: false },
        });
      }
      return tx.erpAccount.create({ data });
    });
  }

  async updateAccount(id: number, data: any) {
    const existing = await this.prisma.erpAccount.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('结算账户不存在');

    return this.prisma.$transaction(async (tx) => {
      if (data.defaultStatus) {
        await tx.erpAccount.updateMany({
          where: { id: { not: id }, defaultStatus: true },
          data: { defaultStatus: false },
        });
      }
      return tx.erpAccount.update({ where: { id }, data });
    });
  }

  async removeAccount(id: number) {
    const existing = await this.prisma.erpAccount.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('结算账户不存在');
    return this.prisma.erpAccount.delete({ where: { id } });
  }
}
