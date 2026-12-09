import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class MesBaseService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Workshop & Workstation =================

  async findWorkshops() {
    return this.prisma.mesWorkshop.findMany({ orderBy: { id: 'desc' } });
  }

  async createWorkshop(data: any) {
    return this.prisma.mesWorkshop.create({ data });
  }

  async updateWorkshop(id: number, data: any) {
    const ws = await this.prisma.mesWorkshop.findUnique({ where: { id } });
    if (!ws) throw new NotFoundException('车间不存在');
    return this.prisma.mesWorkshop.update({ where: { id }, data });
  }

  async removeWorkshop(id: number) {
    const ws = await this.prisma.mesWorkshop.findUnique({ where: { id } });
    if (!ws) throw new NotFoundException('车间不存在');
    return this.prisma.mesWorkshop.delete({ where: { id } });
  }

  async findWorkstations(workshopId?: number) {
    return this.prisma.mesWorkstation.findMany({
      where: workshopId ? { workshopId } : {},
      orderBy: { id: 'desc' },
    });
  }

  async createWorkstation(data: any) {
    return this.prisma.mesWorkstation.create({ data });
  }

  async updateWorkstation(id: number, data: any) {
    const st = await this.prisma.mesWorkstation.findUnique({ where: { id } });
    if (!st) throw new NotFoundException('工作站不存在');
    return this.prisma.mesWorkstation.update({ where: { id }, data });
  }

  async removeWorkstation(id: number) {
    const st = await this.prisma.mesWorkstation.findUnique({ where: { id } });
    if (!st) throw new NotFoundException('工作站不存在');
    return this.prisma.mesWorkstation.delete({ where: { id } });
  }

  // ================= Item & BOM =================

  async findItems(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.code) where.code = { contains: query.code };
    if (query?.itemOrProd) where.itemOrProd = query.itemOrProd;

    return paginateQuery(this.prisma, 'mesItem', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createItem(data: any) {
    return this.prisma.mesItem.create({ data });
  }

  async updateItem(id: number, data: any) {
    const item = await this.prisma.mesItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('MES 物料不存在');
    return this.prisma.mesItem.update({ where: { id }, data });
  }

  async removeItem(id: number) {
    const item = await this.prisma.mesItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('MES 物料不存在');
    return this.prisma.mesItem.delete({ where: { id } });
  }

  async findBomByProduct(productItemId: number) {
    return this.prisma.mesProductBom.findMany({
      where: { productItemId },
      orderBy: { id: 'asc' },
    });
  }

  async createBom(data: any) {
    if (data.productItemId === data.materialItemId) {
      throw new BadRequestException('成品与BOM子物料不能为同一物料');
    }
    return this.prisma.mesProductBom.upsert({
      where: {
        productItemId_materialItemId: {
          productItemId: data.productItemId,
          materialItemId: data.materialItemId,
        },
      },
      update: { quantity: data.quantity, unit: data.unit, remark: data.remark },
      create: data,
    });
  }

  async removeBom(id: number) {
    const bom = await this.prisma.mesProductBom.findUnique({ where: { id } });
    if (!bom) throw new NotFoundException('BOM 项不存在');
    return this.prisma.mesProductBom.delete({ where: { id } });
  }

  async explodeBom(productItemId: number, targetQuantity: number) {
    const boms = await this.findBomByProduct(productItemId);
    return boms.map((line) => ({
      materialItemId: line.materialItemId,
      unit: line.unit,
      perUnitQty: line.quantity,
      requiredQty: Number((line.quantity * targetQuantity).toFixed(4)),
    }));
  }

  // ================= Machinery =================

  async findMachineries() {
    return this.prisma.mesMachinery.findMany({ orderBy: { id: 'desc' } });
  }

  async createMachinery(data: any) {
    return this.prisma.mesMachinery.create({ data });
  }

  async updateMachinery(id: number, data: any) {
    const mac = await this.prisma.mesMachinery.findUnique({ where: { id } });
    if (!mac) throw new NotFoundException('设备不存在');
    return this.prisma.mesMachinery.update({ where: { id }, data });
  }

  async removeMachinery(id: number) {
    const mac = await this.prisma.mesMachinery.findUnique({ where: { id } });
    if (!mac) throw new NotFoundException('设备不存在');
    return this.prisma.mesMachinery.delete({ where: { id } });
  }
}
