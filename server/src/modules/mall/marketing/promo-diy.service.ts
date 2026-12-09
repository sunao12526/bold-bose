import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { paginateQuery } from '../../../shared/pagination';

export interface RewardRule {
  limitPrice: number; // 满多少（分）
  discountPrice?: number; // 减多少（分）
  discountPercent?: number; // 打几折（例如 85 表示 8.5 折）
}

@Injectable()
export class MallPromoDiyService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= 满减 / 折扣 / 积分商城活动 =================

  calculateRewardDiscount(orderPriceCents: number, rules: RewardRule[]): number {
    if (!Array.isArray(rules) || rules.length === 0 || orderPriceCents <= 0) {
      return 0;
    }

    const matched = rules
      .filter((r) => orderPriceCents >= Number(r.limitPrice || 0))
      .sort((a, b) => Number(b.limitPrice || 0) - Number(a.limitPrice || 0));

    if (matched.length === 0) return 0;

    let bestDiscount = 0;
    for (const rule of matched) {
      let discount = 0;
      if (rule.discountPrice !== undefined && rule.discountPrice > 0) {
        discount = Math.min(orderPriceCents, Math.floor(rule.discountPrice));
      } else if (
        rule.discountPercent !== undefined &&
        rule.discountPercent > 0 &&
        rule.discountPercent < 100
      ) {
        discount = Math.floor(
          (orderPriceCents * (100 - rule.discountPercent)) / 100,
        );
      }
      if (discount > bestDiscount) {
        bestDiscount = discount;
      }
    }
    return bestDiscount;
  }

  async findActivities(query: any) {
    const where: any = {};
    if (query?.type) where.type = query.type;
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'mallPromotionActivity', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneActivity(id: number) {
    const act = await this.prisma.mallPromotionActivity.findUnique({
      where: { id },
    });
    if (!act) throw new NotFoundException('营销活动不存在');
    return act;
  }

  async createActivity(data: any) {
    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);
    if (endTime <= startTime) {
      throw new BadRequestException('活动结束时间必须晚于开始时间');
    }

    return this.prisma.mallPromotionActivity.create({
      data: {
        type: data.type,
        name: data.name,
        status: data.status ?? CommonStatus.ENABLE,
        startTime,
        endTime,
        remark: data.remark ?? null,
        spuId: data.spuId ?? null,
        stock: data.stock ?? null,
        totalStock: data.stock ?? null,
        rules: data.rules ?? [],
      },
    });
  }

  async updateActivity(id: number, data: any) {
    await this.findOneActivity(id);
    const updateData: any = { ...data };
    if (data.startTime !== undefined) updateData.startTime = new Date(data.startTime);
    if (data.endTime !== undefined) updateData.endTime = new Date(data.endTime);
    return this.prisma.mallPromotionActivity.update({
      where: { id },
      data: updateData,
    });
  }

  async closeActivity(id: number) {
    await this.findOneActivity(id);
    return this.prisma.mallPromotionActivity.update({
      where: { id },
      data: { status: CommonStatus.DISABLE },
    });
  }

  async removeActivity(id: number) {
    await this.findOneActivity(id);
    return this.prisma.mallPromotionActivity.delete({ where: { id } });
  }

  // ================= DIY 装修模板与页面 =================

  async findTemplates(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    return paginateQuery(this.prisma, 'mallDiyTemplate', query || {}, {
      where,
      orderBy: [{ used: 'desc' }, { id: 'desc' }],
    });
  }

  async findOneTemplate(id: number) {
    const tpl = await this.prisma.mallDiyTemplate.findUnique({ where: { id } });
    if (!tpl) throw new NotFoundException('装修模板不存在');
    return tpl;
  }

  async createTemplate(data: any) {
    return this.prisma.mallDiyTemplate.create({
      data: {
        name: data.name,
        remark: data.remark ?? null,
        previewPicUrls: data.previewPicUrls ?? [],
        property: data.property ?? {},
      },
    });
  }

  async updateTemplate(id: number, data: any) {
    await this.findOneTemplate(id);
    return this.prisma.mallDiyTemplate.update({ where: { id }, data });
  }

  async useTemplate(id: number) {
    await this.findOneTemplate(id);
    return this.prisma.$transaction(async (tx) => {
      await tx.mallDiyTemplate.updateMany({
        where: { id: { not: id }, used: true },
        data: { used: false },
      });
      return tx.mallDiyTemplate.update({
        where: { id },
        data: { used: true, usedTime: new Date() },
      });
    });
  }

  async getUsedTemplate() {
    const tpl = await this.prisma.mallDiyTemplate.findFirst({
      where: { used: true },
      orderBy: { usedTime: 'desc' },
    });
    if (!tpl) {
      return null;
    }
    const pages = await this.prisma.mallDiyPage.findMany({
      where: { templateId: tpl.id },
      orderBy: { id: 'asc' },
    });
    return { ...tpl, pages };
  }

  async removeTemplate(id: number) {
    const tpl = await this.findOneTemplate(id);
    if (tpl.used) {
      throw new BadRequestException('正在使用中的装修模板不可删除');
    }
    return this.prisma.mallDiyTemplate.delete({ where: { id } });
  }

  async findPages(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.templateId) where.templateId = Number(query.templateId);
    return paginateQuery(this.prisma, 'mallDiyPage', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOnePage(id: number) {
    const page = await this.prisma.mallDiyPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('装修页面不存在');
    return page;
  }

  async createPage(data: any) {
    return this.prisma.mallDiyPage.create({
      data: {
        templateId: data.templateId ?? null,
        name: data.name,
        remark: data.remark ?? null,
        previewPicUrls: data.previewPicUrls ?? [],
        property: data.property ?? {},
      },
    });
  }

  async updatePage(id: number, data: any) {
    await this.findOnePage(id);
    return this.prisma.mallDiyPage.update({ where: { id }, data });
  }

  async removePage(id: number) {
    await this.findOnePage(id);
    return this.prisma.mallDiyPage.delete({ where: { id } });
  }
}
