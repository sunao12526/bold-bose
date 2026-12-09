import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class FmsService {
  constructor(private readonly prisma: PrismaService) {}

  private nextMonthPeriod(period: string): string {
    const [yearStr, monthStr] = period.split('-');
    let year = Number(yearStr);
    let month = Number(monthStr) + 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
    return `${year}-${String(month).padStart(2, '0')}`;
  }

  // ================= AccountSet / Currency / Subject / VoucherWord =================

  async findAccountSets() {
    return this.prisma.fmsAccountSet.findMany({ orderBy: { id: 'desc' } });
  }

  async createAccountSet(data: any) {
    return this.prisma.fmsAccountSet.create({
      data: {
        name: data.name,
        companyName: data.companyName,
        startPeriod: data.startPeriod,
        currentPeriod: data.startPeriod,
        baseCurrency: data.baseCurrency ?? 'CNY',
        status: data.status,
      },
    });
  }

  async findCurrencies(accountSetId: number) {
    return this.prisma.fmsCurrency.findMany({
      where: { accountSetId },
      orderBy: { id: 'asc' },
    });
  }

  async createCurrency(data: any) {
    return this.prisma.fmsCurrency.create({ data });
  }

  async findSubjects(accountSetId: number) {
    return this.prisma.fmsSubject.findMany({
      where: { accountSetId },
      orderBy: { code: 'asc' },
    });
  }

  async createSubject(data: any) {
    const dup = await this.prisma.fmsSubject.findUnique({
      where: {
        accountSetId_code: {
          accountSetId: data.accountSetId,
          code: data.code,
        },
      },
    });
    if (dup) {
      throw new BadRequestException(`科目编码 [${data.code}] 在当前账套中已存在`);
    }
    return this.prisma.fmsSubject.create({ data });
  }

  async updateSubject(id: number, data: any) {
    const sub = await this.prisma.fmsSubject.findUnique({ where: { id } });
    if (!sub) throw new NotFoundException('会计科目不存在');
    return this.prisma.fmsSubject.update({ where: { id }, data });
  }

  async findVoucherWords(accountSetId: number) {
    return this.prisma.fmsVoucherWord.findMany({
      where: { accountSetId },
      orderBy: { id: 'asc' },
    });
  }

  async createVoucherWord(data: any) {
    return this.prisma.fmsVoucherWord.create({ data });
  }

  // ================= Voucher Engine =================

  async findVouchers(query: any) {
    const where: any = { accountSetId: Number(query.accountSetId) };
    if (query?.period) where.period = query.period;
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'fmsVoucher', query || {}, {
      where,
      include: { entries: { orderBy: { id: 'asc' } } },
      orderBy: [{ voucherNo: 'desc' }, { id: 'desc' }],
    });
  }

  async findOneVoucher(id: number) {
    const voucher = await this.prisma.fmsVoucher.findUnique({
      where: { id },
      include: { entries: { orderBy: { id: 'asc' } } },
    });
    if (!voucher) throw new NotFoundException('记账凭证不存在');
    return voucher;
  }

  private async ensurePeriodOpen(accountSetId: number, period: string) {
    const closing = await this.prisma.fmsClosingPeriod.findUnique({
      where: { accountSetId_period: { accountSetId, period } },
    });
    if (closing?.closed) {
      throw new BadRequestException(`会计期间 [${period}] 已结账，禁止操作凭证`);
    }
  }

  async createVoucher(userId: number, data: any) {
    await this.ensurePeriodOpen(data.accountSetId, data.period);

    const entries = data.entries || [];
    if (entries.length < 2) {
      throw new BadRequestException('记账凭证至少需要两条分录');
    }

    let totalDebit = 0;
    let totalCredit = 0;
    for (const entry of entries) {
      const debit = Number(entry.debit || 0);
      const credit = Number(entry.credit || 0);
      if ((debit > 0 && credit > 0) || (debit === 0 && credit === 0)) {
        throw new BadRequestException(
          '每条分录必须在借方或贷方单侧记账且金额大于 0',
        );
      }
      totalDebit += debit;
      totalCredit += credit;
    }

    if (totalDebit !== totalCredit || totalDebit <= 0) {
      throw new BadRequestException(
        `借贷不平衡：借方总额 ${totalDebit} 分，贷方总额 ${totalCredit} 分`,
      );
    }

    const lastVoucher = await this.prisma.fmsVoucher.findFirst({
      where: {
        accountSetId: data.accountSetId,
        period: data.period,
        voucherWord: data.voucherWord ?? '记',
      },
      orderBy: { voucherNo: 'desc' },
      select: { voucherNo: true },
    });
    const nextNo = (lastVoucher?.voucherNo ?? 0) + 1;

    return this.prisma.fmsVoucher.create({
      data: {
        accountSetId: data.accountSetId,
        period: data.period,
        voucherWord: data.voucherWord ?? '记',
        voucherNo: nextNo,
        voucherDate: new Date(data.voucherDate),
        attachments: data.attachments ?? 0,
        totalDebit,
        totalCredit,
        status: 10,
        creatorId: userId,
        remark: data.remark ?? null,
        entries: {
          create: entries.map((e: any) => ({
            digest: e.digest,
            subjectId: e.subjectId,
            debit: Number(e.debit || 0),
            credit: Number(e.credit || 0),
            currency: e.currency ?? 'CNY',
          })),
        },
      },
      include: { entries: true },
    });
  }

  async auditVoucher(id: number, userId: number) {
    const voucher = await this.findOneVoucher(id);
    if (voucher.status !== 10) {
      throw new BadRequestException('仅草稿状态凭证允许审核');
    }
    return this.prisma.fmsVoucher.update({
      where: { id },
      data: { status: 20, auditorId: userId },
    });
  }

  async postVoucher(id: number, userId: number) {
    const voucher = await this.findOneVoucher(id);
    if (voucher.status !== 20) {
      throw new BadRequestException('仅已审核凭证允许过账记入总账');
    }
    await this.ensurePeriodOpen(voucher.accountSetId, voucher.period);
    return this.prisma.fmsVoucher.update({
      where: { id },
      data: { status: 30, posterId: userId },
    });
  }

  async unpostVoucher(id: number) {
    const voucher = await this.findOneVoucher(id);
    if (voucher.status !== 30) {
      throw new BadRequestException('仅已过账凭证支持反过账');
    }
    await this.ensurePeriodOpen(voucher.accountSetId, voucher.period);
    return this.prisma.fmsVoucher.update({
      where: { id },
      data: { status: 20, posterId: null },
    });
  }

  async removeVoucher(id: number) {
    const voucher = await this.findOneVoucher(id);
    if (voucher.status !== 10) {
      throw new BadRequestException('仅草稿状态凭证允许删除');
    }
    return this.prisma.fmsVoucher.delete({ where: { id } });
  }

  // ================= General Ledger & Trial Balance & Reports =================

  async getTrialBalance(accountSetId: number, period?: string) {
    const subjects = await this.prisma.fmsSubject.findMany({
      where: { accountSetId },
      orderBy: { code: 'asc' },
    });

    const postedVouchers = await this.prisma.fmsVoucher.findMany({
      where: {
        accountSetId,
        status: 30,
        ...(period ? { period } : {}),
      },
      include: { entries: true },
    });

    const debitMap = new Map<number, number>();
    const creditMap = new Map<number, number>();

    for (const v of postedVouchers) {
      for (const e of v.entries) {
        debitMap.set(e.subjectId, (debitMap.get(e.subjectId) || 0) + e.debit);
        creditMap.set(e.subjectId, (creditMap.get(e.subjectId) || 0) + e.credit);
      }
    }

    let totalPeriodDebit = 0;
    let totalPeriodCredit = 0;

    const rows = subjects.map((sub) => {
      const periodDebit = debitMap.get(sub.id) || 0;
      const periodCredit = creditMap.get(sub.id) || 0;
      totalPeriodDebit += periodDebit;
      totalPeriodCredit += periodCredit;

      const endingBalance =
        sub.balanceDir === 1
          ? sub.initialBalance + periodDebit - periodCredit
          : sub.initialBalance + periodCredit - periodDebit;

      return {
        subjectId: sub.id,
        code: sub.code,
        name: sub.name,
        category: sub.category,
        balanceDir: sub.balanceDir,
        initialBalance: sub.initialBalance,
        periodDebit,
        periodCredit,
        endingBalance,
      };
    });

    return {
      accountSetId,
      period: period ?? 'ALL',
      rows,
      totalPeriodDebit,
      totalPeriodCredit,
      balanced: totalPeriodDebit === totalPeriodCredit,
    };
  }

  async getFinancialStatements(accountSetId: number, period?: string) {
    const tb = await this.getTrialBalance(accountSetId, period);

    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;
    let profitDebit = 0;
    let profitCredit = 0;

    for (const row of tb.rows) {
      if (row.category === 1) totalAssets += row.endingBalance;
      else if (row.category === 2) totalLiabilities += row.endingBalance;
      else if (row.category === 3) totalEquity += row.endingBalance;
      else if (row.category === 5) {
        profitDebit += row.periodDebit;
        profitCredit += row.periodCredit;
      }
    }

    const netProfit = profitCredit - profitDebit;

    return {
      accountSetId,
      period: tb.period,
      balanceSheet: {
        totalAssets,
        totalLiabilities,
        totalEquity,
        undistributedProfit: netProfit,
        balanced: totalAssets === totalLiabilities + totalEquity + netProfit,
      },
      incomeStatement: {
        operatingIncome: profitCredit,
        operatingCostAndExpense: profitDebit,
        netProfit,
      },
    };
  }

  // ================= Closing Period =================

  async closePeriod(accountSetId: number, period: string, userId: number) {
    const accountSet = await this.prisma.fmsAccountSet.findUnique({
      where: { id: accountSetId },
    });
    if (!accountSet) throw new NotFoundException('财务账套不存在');

    const unpostedCount = await this.prisma.fmsVoucher.count({
      where: {
        accountSetId,
        period,
        status: { lt: 30 },
      },
    });
    if (unpostedCount > 0) {
      throw new BadRequestException(
        `期间 [${period}] 仍有 ${unpostedCount} 张未过账凭证，请全部过账后再结账`,
      );
    }

    const nextPeriod = this.nextMonthPeriod(period);

    return this.prisma.$transaction(async (tx) => {
      const closing = await tx.fmsClosingPeriod.upsert({
        where: { accountSetId_period: { accountSetId, period } },
        update: { closed: true, closedBy: userId, closedAt: new Date() },
        create: { accountSetId, period, closed: true, closedBy: userId },
      });

      const updatedSet = await tx.fmsAccountSet.update({
        where: { id: accountSetId },
        data: { currentPeriod: nextPeriod },
      });

      return { closing, accountSet: updatedSet };
    });
  }
}
