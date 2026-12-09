import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { paginateQuery } from '../../../shared/pagination';

export const BrokerageBizType = {
  ORDER_FIRST: 1,
  ORDER_SECOND: 2,
  WITHDRAW: 3,
} as const;

export const BrokerageRecordStatus = {
  WAIT_SETTLEMENT: 0,
  SETTLED: 1,
  CANCELLED: 2,
} as const;

export const BrokerageWithdrawStatus = {
  AUDITING: 0,
  AUDIT_SUCCESS: 10,
  AUDIT_FAIL: 20,
} as const;

@Injectable()
export class MallBrokerageService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureBrokerageUser(userId: number) {
    const existing = await this.prisma.mallBrokerageUser.findUnique({
      where: { userId },
    });
    if (existing) return existing;

    return this.prisma.mallBrokerageUser.create({
      data: {
        userId,
        brokerageEnabled: false,
        price: 0,
        frozenPrice: 0,
      },
    });
  }

  private async ensureNoBindingCycle(userId: number, targetBindUserId: number) {
    const visited = new Set<number>([userId]);
    let cursorId: number | null = targetBindUserId;

    while (cursorId) {
      if (visited.has(cursorId)) {
        throw new BadRequestException('推广绑定关系存在循环引用，操作被拒绝');
      }
      visited.add(cursorId);
      const node = await this.prisma.mallBrokerageUser.findUnique({
        where: { userId: cursorId },
        select: { bindUserId: true },
      });
      cursorId = node?.bindUserId ?? null;
    }
  }

  async bindUser(userId: number, bindUserId: number) {
    if (userId === bindUserId) {
      throw new BadRequestException('不能绑定自己作为推广人');
    }

    const user = await this.ensureBrokerageUser(userId);
    if (user.bindUserId === bindUserId) {
      return user;
    }

    const target = await this.prisma.mallBrokerageUser.findUnique({
      where: { userId: bindUserId },
    });
    if (!target || !target.brokerageEnabled) {
      throw new BadRequestException('目标推广人未开通分销推广资格');
    }

    await this.ensureNoBindingCycle(userId, bindUserId);

    return this.prisma.mallBrokerageUser.update({
      where: { userId },
      data: {
        bindUserId,
        bindUserTime: new Date(),
      },
    });
  }

  async updateBrokerageEnabled(userId: number, enabled: boolean) {
    await this.ensureBrokerageUser(userId);
    return this.prisma.mallBrokerageUser.update({
      where: { userId },
      data: {
        brokerageEnabled: enabled,
        brokerageTime: enabled ? new Date() : null,
      },
    });
  }

  async updateBindUser(userId: number, bindUserId: number | null) {
    await this.ensureBrokerageUser(userId);
    if (bindUserId === null) {
      return this.prisma.mallBrokerageUser.update({
        where: { userId },
        data: { bindUserId: null, bindUserTime: null },
      });
    }
    return this.bindUser(userId, bindUserId);
  }

  async findUsers(query: any) {
    const where: any = {};
    if (query?.userId) where.userId = Number(query.userId);
    if (query?.bindUserId) where.bindUserId = Number(query.bindUserId);
    if (query?.brokerageEnabled !== undefined) {
      where.brokerageEnabled =
        query.brokerageEnabled === true || query.brokerageEnabled === 'true';
    }

    return paginateQuery(this.prisma, 'mallBrokerageUser', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async settleOrderBrokerage(opts: {
    orderId: number | string;
    buyerUserId: number;
    payPrice: number;
    firstRate?: number;
    secondRate?: number;
    frozenDays?: number;
  }) {
    if (!opts.payPrice || opts.payPrice <= 0) {
      return [];
    }

    const buyer = await this.prisma.mallBrokerageUser.findUnique({
      where: { userId: opts.buyerUserId },
    });
    if (!buyer || !buyer.bindUserId) {
      return [];
    }

    const firstPromoter = await this.prisma.mallBrokerageUser.findUnique({
      where: { userId: buyer.bindUserId },
    });
    const secondPromoter =
      firstPromoter?.bindUserId
        ? await this.prisma.mallBrokerageUser.findUnique({
            where: { userId: firstPromoter.bindUserId },
          })
        : null;

    const firstRate = opts.firstRate ?? 0.1;
    const secondRate = opts.secondRate ?? 0.05;
    const frozenDays = Math.max(0, opts.frozenDays ?? 0);
    const isFrozen = frozenDays > 0;
    const unfreezeTime = isFrozen
      ? new Date(Date.now() + frozenDays * 24 * 3600 * 1000)
      : new Date();
    const recordStatus = isFrozen
      ? BrokerageRecordStatus.WAIT_SETTLEMENT
      : BrokerageRecordStatus.SETTLED;

    return this.prisma.$transaction(async (tx) => {
      const records: any[] = [];

      const creditPromoter = async (
        promoter: any,
        rate: number,
        level: number,
        bizType: number,
      ) => {
        if (!promoter || !promoter.brokerageEnabled || rate <= 0) return;
        const commission = Math.floor(opts.payPrice * rate);
        if (commission <= 0) return;

        const updatedPromoter = await tx.mallBrokerageUser.update({
          where: { userId: promoter.userId },
          data: isFrozen
            ? { frozenPrice: { increment: commission } }
            : { price: { increment: commission } },
        });

        const record = await tx.mallBrokerageRecord.create({
          data: {
            userId: promoter.userId,
            bizId: String(opts.orderId),
            bizType,
            title: level === 1 ? '一级推广订单佣金' : '二级推广订单佣金',
            price: commission,
            totalPrice: updatedPromoter.price,
            description: `订单 ${opts.orderId} 消费 ${opts.payPrice} 分，按 ${(rate * 100).toFixed(1)}% 返佣`,
            status: recordStatus,
            frozenDays,
            unfreezeTime,
            sourceUserLevel: level,
            sourceUserId: opts.buyerUserId,
          },
        });
        records.push(record);
      };

      await creditPromoter(
        firstPromoter,
        firstRate,
        1,
        BrokerageBizType.ORDER_FIRST,
      );
      await creditPromoter(
        secondPromoter,
        secondRate,
        2,
        BrokerageBizType.ORDER_SECOND,
      );

      return records;
    });
  }

  async unfreezeRecord(recordId: number) {
    const record = await this.prisma.mallBrokerageRecord.findUnique({
      where: { id: recordId },
    });
    if (!record) throw new NotFoundException('佣金流水记录不存在');
    if (record.status !== BrokerageRecordStatus.WAIT_SETTLEMENT) {
      throw new BadRequestException('仅待结算状态的佣金支持解冻');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.mallBrokerageUser.update({
        where: { userId: record.userId },
        data: {
          frozenPrice: { decrement: record.price },
          price: { increment: record.price },
        },
      });

      return tx.mallBrokerageRecord.update({
        where: { id: recordId },
        data: {
          status: BrokerageRecordStatus.SETTLED,
          unfreezeTime: new Date(),
        },
      });
    });
  }

  async findRecords(query: any) {
    const where: any = {};
    if (query?.userId) where.userId = Number(query.userId);
    if (query?.bizType) where.bizType = Number(query.bizType);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'mallBrokerageRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createWithdraw(
    userId: number,
    data: {
      price: number;
      type?: number;
      name?: string | null;
      accountNo?: string | null;
      bankName?: string | null;
    },
  ) {
    if (data.price < 100) {
      throw new BadRequestException('最低提现金额为 1 元（100 分）');
    }

    const user = await this.ensureBrokerageUser(userId);
    if (!user.brokerageEnabled) {
      throw new BadRequestException('当前账号未开通分销资格，无法提现');
    }
    if (user.price < data.price) {
      throw new BadRequestException('可用佣金余额不足');
    }

    return this.prisma.$transaction(async (tx) => {
      const deducted = await tx.mallBrokerageUser.updateMany({
        where: { userId, price: { gte: data.price } },
        data: { price: { decrement: data.price } },
      });
      if (deducted.count === 0) {
        throw new BadRequestException('可用佣金余额不足');
      }

      const latestUser = await tx.mallBrokerageUser.findUnique({
        where: { userId },
      });

      const withdraw = await tx.mallBrokerageWithdraw.create({
        data: {
          userId,
          price: data.price,
          feePrice: 0,
          totalPrice: data.price,
          type: data.type ?? 1,
          name: data.name ?? null,
          accountNo: data.accountNo ?? null,
          bankName: data.bankName ?? null,
          status: BrokerageWithdrawStatus.AUDITING,
        },
      });

      await tx.mallBrokerageRecord.create({
        data: {
          userId,
          bizId: String(withdraw.id),
          bizType: BrokerageBizType.WITHDRAW,
          title: '佣金提现申请',
          price: -data.price,
          totalPrice: latestUser?.price ?? 0,
          description: `申请提现 ${data.price} 分`,
          status: BrokerageRecordStatus.SETTLED,
        },
      });

      return withdraw;
    });
  }

  async auditWithdraw(id: number, approved: boolean, auditReason?: string) {
    const withdraw = await this.prisma.mallBrokerageWithdraw.findUnique({
      where: { id },
    });
    if (!withdraw) throw new NotFoundException('提现申请不存在');
    if (withdraw.status !== BrokerageWithdrawStatus.AUDITING) {
      throw new BadRequestException('该提现申请已审核，请勿重复处理');
    }

    return this.prisma.$transaction(async (tx) => {
      if (!approved) {
        await tx.mallBrokerageUser.update({
          where: { userId: withdraw.userId },
          data: { price: { increment: withdraw.totalPrice } },
        });
      }

      return tx.mallBrokerageWithdraw.update({
        where: { id },
        data: {
          status: approved
            ? BrokerageWithdrawStatus.AUDIT_SUCCESS
            : BrokerageWithdrawStatus.AUDIT_FAIL,
          auditReason: auditReason ?? (approved ? '审核通过' : '审核驳回'),
          auditTime: new Date(),
        },
      });
    });
  }

  async findWithdraws(query: any) {
    const where: any = {};
    if (query?.userId) where.userId = Number(query.userId);
    if (query?.type) where.type = Number(query.type);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'mallBrokerageWithdraw', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async getUserSummary(userId: number) {
    const user = await this.ensureBrokerageUser(userId);
    const firstLevelUsers = await this.prisma.mallBrokerageUser.findMany({
      where: { bindUserId: userId },
      select: { userId: true },
    });
    const firstIds = firstLevelUsers.map((u) => u.userId);
    const secondCount =
      firstIds.length > 0
        ? await this.prisma.mallBrokerageUser.count({
            where: { bindUserId: { in: firstIds } },
          })
        : 0;

    const withdrawAgg = await this.prisma.mallBrokerageWithdraw.aggregate({
      where: { userId, status: BrokerageWithdrawStatus.AUDIT_SUCCESS },
      _sum: { totalPrice: true },
    });

    return {
      userId,
      brokerageEnabled: user.brokerageEnabled,
      price: user.price,
      frozenPrice: user.frozenPrice,
      withdrawPrice: withdrawAgg._sum.totalPrice ?? 0,
      firstBrokerageUserCount: firstIds.length,
      secondBrokerageUserCount: secondCount,
    };
  }
}
