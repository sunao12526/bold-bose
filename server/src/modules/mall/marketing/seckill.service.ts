import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { paginateQuery } from '../../../shared/pagination';

@Injectable()
export class MallSeckillService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Seckill Config =================

  async findAllConfigs(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'mallSeckillConfig', query || {}, {
      where,
      orderBy: { startTime: 'asc' },
    });
  }

  async findEnabledConfigs() {
    return this.prisma.mallSeckillConfig.findMany({
      where: { status: CommonStatus.ENABLE },
      orderBy: { startTime: 'asc' },
    });
  }

  async findOneConfig(id: number) {
    const cfg = await this.prisma.mallSeckillConfig.findUnique({ where: { id } });
    if (!cfg) throw new NotFoundException('秒杀时段配置不存在');
    return cfg;
  }

  async createConfig(data: any) {
    return this.prisma.mallSeckillConfig.create({
      data: {
        name: data.name,
        startTime: data.startTime,
        endTime: data.endTime,
        sliderPicUrls: data.sliderPicUrls ?? [],
        status: data.status ?? CommonStatus.ENABLE,
      },
    });
  }

  async updateConfig(id: number, data: any) {
    await this.findOneConfig(id);
    return this.prisma.mallSeckillConfig.update({ where: { id }, data });
  }

  async removeConfig(id: number) {
    await this.findOneConfig(id);
    return this.prisma.mallSeckillConfig.delete({ where: { id } });
  }

  // ================= Seckill Activity =================

  private sumProductStock(products: Array<{ stock: number }>): number {
    return products.reduce((sum, p) => sum + Math.max(0, Number(p.stock || 0)), 0);
  }

  async findAllActivities(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    const result = await paginateQuery<any>(
      this.prisma,
      'mallSeckillActivity',
      query || {},
      {
        where,
        orderBy: [{ sort: 'asc' }, { id: 'desc' }],
      },
    );

    if (query?.configId) {
      const targetConfigId = Number(query.configId);
      const filtered = result.items.filter(
        (item) =>
          Array.isArray(item.configIds) && item.configIds.includes(targetConfigId),
      );
      return { items: filtered, total: filtered.length };
    }

    return result;
  }

  async findOneActivity(id: number) {
    const activity = await this.prisma.mallSeckillActivity.findUnique({
      where: { id },
    });
    if (!activity) throw new NotFoundException('秒杀活动不存在');
    return activity;
  }

  async createActivity(data: any) {
    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);
    if (endTime <= startTime) {
      throw new BadRequestException('结束时间必须晚于开始时间');
    }

    const totalStock = this.sumProductStock(data.products || []);
    return this.prisma.mallSeckillActivity.create({
      data: {
        spuId: data.spuId,
        name: data.name,
        status: data.status ?? CommonStatus.ENABLE,
        remark: data.remark ?? null,
        startTime,
        endTime,
        sort: data.sort ?? 0,
        configIds: data.configIds,
        totalLimitCount: data.totalLimitCount ?? null,
        singleLimitCount: data.singleLimitCount ?? null,
        stock: totalStock,
        totalStock,
        products: data.products,
      },
    });
  }

  async updateActivity(id: number, data: any) {
    await this.findOneActivity(id);
    const updateData: any = { ...data };
    if (data.startTime !== undefined) updateData.startTime = new Date(data.startTime);
    if (data.endTime !== undefined) updateData.endTime = new Date(data.endTime);
    if (data.products !== undefined) {
      const totalStock = this.sumProductStock(data.products);
      updateData.stock = totalStock;
      updateData.totalStock = totalStock;
    }

    return this.prisma.mallSeckillActivity.update({
      where: { id },
      data: updateData,
    });
  }

  async closeActivity(id: number) {
    await this.findOneActivity(id);
    return this.prisma.mallSeckillActivity.update({
      where: { id },
      data: { status: CommonStatus.DISABLE },
    });
  }

  async removeActivity(id: number) {
    await this.findOneActivity(id);
    return this.prisma.mallSeckillActivity.delete({ where: { id } });
  }
}
