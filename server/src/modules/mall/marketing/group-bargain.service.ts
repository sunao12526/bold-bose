import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { paginateQuery } from '../../../shared/pagination';

export const CombinationStatus = {
  IN_PROGRESS: 0,
  SUCCESS: 1,
  FAILED: 2,
} as const;

export const BargainStatus = {
  IN_PROGRESS: 1,
  SUCCESS: 2,
  FAILED: 3,
} as const;

@Injectable()
export class MallGroupBargainService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= 拼团活动管理 =================

  async findCombinationActivities(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'mallCombinationActivity', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneCombinationActivity(id: number) {
    const act = await this.prisma.mallCombinationActivity.findUnique({
      where: { id },
    });
    if (!act) throw new NotFoundException('拼团活动不存在');
    return act;
  }

  async createCombinationActivity(data: any) {
    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);
    if (endTime <= startTime) {
      throw new BadRequestException('拼团结束时间必须晚于开始时间');
    }

    return this.prisma.mallCombinationActivity.create({
      data: {
        name: data.name,
        spuId: data.spuId,
        totalLimitCount: data.totalLimitCount ?? null,
        singleLimitCount: data.singleLimitCount ?? null,
        startTime,
        endTime,
        userSize: data.userSize ?? 2,
        limitDuration: data.limitDuration ?? 24,
        virtualGroup: data.virtualGroup ?? false,
        status: data.status ?? CommonStatus.ENABLE,
        products: data.products,
      },
    });
  }

  async updateCombinationActivity(id: number, data: any) {
    await this.findOneCombinationActivity(id);
    const updateData: any = { ...data };
    if (data.startTime !== undefined) updateData.startTime = new Date(data.startTime);
    if (data.endTime !== undefined) updateData.endTime = new Date(data.endTime);
    return this.prisma.mallCombinationActivity.update({
      where: { id },
      data: updateData,
    });
  }

  async closeCombinationActivity(id: number) {
    await this.findOneCombinationActivity(id);
    return this.prisma.mallCombinationActivity.update({
      where: { id },
      data: { status: CommonStatus.DISABLE },
    });
  }

  async findCombinationRecords(query: any) {
    const where: any = {};
    if (query?.activityId) where.activityId = Number(query.activityId);
    if (query?.userId) where.userId = Number(query.userId);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'mallCombinationRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async joinOrCreateGroup(
    userId: number,
    data: {
      activityId: number;
      skuId: number;
      count?: number;
      headId?: number;
      orderId?: number;
    },
  ) {
    const activity = await this.findOneCombinationActivity(data.activityId);
    if (activity.status !== CommonStatus.ENABLE) {
      throw new BadRequestException('拼团活动已关闭');
    }

    const now = new Date();
    if (now < activity.startTime || now > activity.endTime) {
      throw new BadRequestException('不在拼团活动有效期内');
    }

    const products = Array.isArray(activity.products)
      ? (activity.products as Array<{ skuId: number; combinationPrice: number }>)
      : [];
    const matchedProduct = products.find((p) => Number(p.skuId) === data.skuId);
    if (!matchedProduct) {
      throw new BadRequestException('该商品 SKU 未参与此拼团活动');
    }

    const member = await this.prisma.memberUser.findUnique({
      where: { id: userId },
      select: { nickname: true, avatar: true },
    });

    if (!data.headId || data.headId === 0) {
      // 开新团（团长）
      const expireTime = new Date(
        now.getTime() + (activity.limitDuration || 24) * 3600 * 1000,
      );
      return this.prisma.mallCombinationRecord.create({
        data: {
          activityId: activity.id,
          spuId: activity.spuId,
          skuId: data.skuId,
          count: data.count ?? 1,
          userId,
          nickname: member?.nickname ?? null,
          avatar: member?.avatar ?? null,
          headId: 0,
          status: CombinationStatus.IN_PROGRESS,
          orderId: data.orderId ?? null,
          combinationPrice: matchedProduct.combinationPrice,
          userSize: activity.userSize,
          userCount: 1,
          virtualGroup: activity.virtualGroup,
          expireTime,
          startTime: now,
        },
      });
    }

    // 参加已有拼团
    const headRecord = await this.prisma.mallCombinationRecord.findUnique({
      where: { id: data.headId },
    });
    if (!headRecord || headRecord.activityId !== activity.id) {
      throw new NotFoundException('拼团团长记录不存在');
    }
    if (headRecord.status !== CombinationStatus.IN_PROGRESS) {
      throw new BadRequestException('该拼团已结束或已满员');
    }
    if (now > headRecord.expireTime) {
      throw new BadRequestException('该拼团已过期');
    }
    if (headRecord.userId === userId) {
      throw new BadRequestException('不能重复参加自己发起的拼团');
    }

    const alreadyJoined = await this.prisma.mallCombinationRecord.findFirst({
      where: { headId: headRecord.id, userId },
    });
    if (alreadyJoined) {
      throw new BadRequestException('您已参与该拼团');
    }

    return this.prisma.$transaction(async (tx) => {
      const nextCount = headRecord.userCount + 1;
      const reachedGoal = nextCount >= headRecord.userSize;
      const nextStatus = reachedGoal
        ? CombinationStatus.SUCCESS
        : CombinationStatus.IN_PROGRESS;
      const endTime = reachedGoal ? now : null;

      const memberRecord = await tx.mallCombinationRecord.create({
        data: {
          activityId: activity.id,
          spuId: activity.spuId,
          skuId: data.skuId,
          count: data.count ?? 1,
          userId,
          nickname: member?.nickname ?? null,
          avatar: member?.avatar ?? null,
          headId: headRecord.id,
          status: nextStatus,
          orderId: data.orderId ?? null,
          combinationPrice: matchedProduct.combinationPrice,
          userSize: headRecord.userSize,
          userCount: nextCount,
          virtualGroup: headRecord.virtualGroup,
          expireTime: headRecord.expireTime,
          startTime: headRecord.startTime,
          endTime,
        },
      });

      await tx.mallCombinationRecord.updateMany({
        where: {
          OR: [{ id: headRecord.id }, { headId: headRecord.id }],
        },
        data: {
          userCount: nextCount,
          ...(reachedGoal
            ? { status: CombinationStatus.SUCCESS, endTime: now }
            : {}),
        },
      });

      return memberRecord;
    });
  }

  // ================= 砍价活动与助力 =================

  async findBargainActivities(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'mallBargainActivity', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneBargainActivity(id: number) {
    const act = await this.prisma.mallBargainActivity.findUnique({
      where: { id },
    });
    if (!act) throw new NotFoundException('砍价活动不存在');
    return act;
  }

  async createBargainActivity(data: any) {
    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);
    if (endTime <= startTime) {
      throw new BadRequestException('砍价结束时间必须晚于开始时间');
    }
    if (data.bargainMinPrice >= data.bargainFirstPrice) {
      throw new BadRequestException('砍价底价必须低于起始价');
    }

    return this.prisma.mallBargainActivity.create({
      data: {
        name: data.name,
        startTime,
        endTime,
        status: data.status ?? CommonStatus.ENABLE,
        spuId: data.spuId,
        skuId: data.skuId,
        bargainFirstPrice: data.bargainFirstPrice,
        bargainMinPrice: data.bargainMinPrice,
        stock: data.stock,
        totalStock: data.stock,
        helpMaxCount: data.helpMaxCount ?? 10,
        bargainCount: data.bargainCount ?? 5,
        totalLimitCount: data.totalLimitCount ?? 1,
        randomMinPrice: data.randomMinPrice ?? 10,
        randomMaxPrice: data.randomMaxPrice ?? 100,
      },
    });
  }

  async updateBargainActivity(id: number, data: any) {
    await this.findOneBargainActivity(id);
    const updateData: any = { ...data };
    if (data.startTime !== undefined) updateData.startTime = new Date(data.startTime);
    if (data.endTime !== undefined) updateData.endTime = new Date(data.endTime);
    return this.prisma.mallBargainActivity.update({
      where: { id },
      data: updateData,
    });
  }

  async closeBargainActivity(id: number) {
    await this.findOneBargainActivity(id);
    return this.prisma.mallBargainActivity.update({
      where: { id },
      data: { status: CommonStatus.DISABLE },
    });
  }

  async findBargainRecords(query: any) {
    const where: any = {};
    if (query?.activityId) where.activityId = Number(query.activityId);
    if (query?.userId) where.userId = Number(query.userId);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'mallBargainRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createBargainRecord(userId: number, activityId: number) {
    const activity = await this.findOneBargainActivity(activityId);
    if (activity.status !== CommonStatus.ENABLE) {
      throw new BadRequestException('砍价活动未启用');
    }

    const now = new Date();
    if (now < activity.startTime || now > activity.endTime) {
      throw new BadRequestException('不在砍价活动有效期内');
    }
    if (activity.stock <= 0) {
      throw new BadRequestException('砍价活动库存不足');
    }

    const userCount = await this.prisma.mallBargainRecord.count({
      where: { activityId, userId },
    });
    if (userCount >= activity.totalLimitCount) {
      throw new BadRequestException('已达到该砍价活动限购次数');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.mallBargainActivity.updateMany({
        where: { id: activityId, stock: { gt: 0 } },
        data: { stock: { decrement: 1 } },
      });
      if (updated.count === 0) {
        throw new BadRequestException('砍价库存已被抢光');
      }

      return tx.mallBargainRecord.create({
        data: {
          activityId,
          userId,
          spuId: activity.spuId,
          skuId: activity.skuId,
          bargainFirstPrice: activity.bargainFirstPrice,
          bargainPrice: activity.bargainFirstPrice,
          status: BargainStatus.IN_PROGRESS,
          endTime: activity.endTime,
        },
      });
    });
  }

  async helpBargain(
    helperUserId: number,
    recordId: number,
    fixedReducePrice?: number,
  ) {
    const record = await this.prisma.mallBargainRecord.findUnique({
      where: { id: recordId },
    });
    if (!record) throw new NotFoundException('砍价记录不存在');
    if (record.status !== BargainStatus.IN_PROGRESS) {
      throw new BadRequestException('该砍价记录已结束');
    }
    if (new Date() > record.endTime) {
      throw new BadRequestException('该砍价已过期');
    }

    const activity = await this.findOneBargainActivity(record.activityId);

    const existingHelp = await this.prisma.mallBargainHelp.findUnique({
      where: {
        recordId_userId: { recordId, userId: helperUserId },
      },
    });
    if (existingHelp) {
      throw new BadRequestException('您已经帮好友砍过一刀了');
    }

    const helpCount = await this.prisma.mallBargainHelp.count({
      where: { recordId },
    });
    if (helpCount >= activity.bargainCount) {
      throw new BadRequestException('该砍价助力人数已达上限');
    }

    const remainingGap = Math.max(
      0,
      record.bargainPrice - activity.bargainMinPrice,
    );
    const minStep = Math.max(1, activity.randomMinPrice);
    const maxStep = Math.max(minStep, activity.randomMaxPrice);
    const rawReduce =
      fixedReducePrice !== undefined
        ? fixedReducePrice
        : Math.floor(Math.random() * (maxStep - minStep + 1)) + minStep;

    const actualReduce = Math.min(remainingGap, Math.max(1, rawReduce));
    const nextPrice = record.bargainPrice - actualReduce;
    const isSuccess = nextPrice <= activity.bargainMinPrice;

    return this.prisma.$transaction(async (tx) => {
      const help = await tx.mallBargainHelp.create({
        data: {
          userId: helperUserId,
          activityId: activity.id,
          recordId,
          reducePrice: actualReduce,
        },
      });

      const updatedRecord = await tx.mallBargainRecord.update({
        where: { id: recordId },
        data: {
          bargainPrice: nextPrice,
          status: isSuccess ? BargainStatus.SUCCESS : BargainStatus.IN_PROGRESS,
        },
      });

      return { help, record: updatedRecord };
    });
  }
}
