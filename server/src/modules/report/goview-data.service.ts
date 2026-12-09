import { BadRequestException, Injectable } from '@nestjs/common';
import { MallOrderStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';

export interface GoViewChartData {
  dimensions: string[];
  source: Record<string, any>[];
}

const FORBIDDEN_SQL_KEYWORDS =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|GRANT|REVOKE|EXECUTE|EXEC|COPY|CALL|DO|SET|VACUUM|INTO|PG_SLEEP|PG_READ_FILE|PG_TERMINATE_BACKEND|LOCK)\b/i;

@Injectable()
export class GoViewDataService {
  constructor(private readonly prisma: PrismaService) {}

  validateReadOnlySql(rawSql: string): string {
    if (!rawSql || typeof rawSql !== 'string') {
      throw new BadRequestException('SQL 语句不能为空');
    }

    const trimmed = rawSql.trim().replace(/;+\s*$/, '').trim();
    if (!trimmed) {
      throw new BadRequestException('SQL 语句不能为空');
    }

    if (
      trimmed.includes('--') ||
      trimmed.includes('/*') ||
      trimmed.includes('*/')
    ) {
      throw new BadRequestException('SQL 查询不允许包含注释符号');
    }

    if (trimmed.includes(';')) {
      throw new BadRequestException('只允许执行单条只读 SELECT 查询');
    }

    if (!/^SELECT\b/i.test(trimmed)) {
      throw new BadRequestException('只允许执行 SELECT 只读查询');
    }

    if (FORBIDDEN_SQL_KEYWORDS.test(trimmed)) {
      throw new BadRequestException('SQL 包含禁止执行的关键字');
    }

    return trimmed;
  }

  private normalizeRow(row: Record<string, any>): Record<string, any> {
    const normalized: Record<string, any> = {};
    for (const [key, value] of Object.entries(row)) {
      normalized[key] = typeof value === 'bigint' ? Number(value) : value;
    }
    return normalized;
  }

  async getDataBySQL(rawSql: string): Promise<GoViewChartData> {
    const cleanSql = this.validateReadOnlySql(rawSql);
    const wrappedSql = `SELECT * FROM (${cleanSql}) AS _goview_sub LIMIT 500`;

    let rows: Record<string, any>[];
    try {
      rows = await this.prisma.$queryRawUnsafe<Record<string, any>[]>(
        wrappedSql,
      );
    } catch (err: any) {
      throw new BadRequestException(`SQL 执行失败: ${err?.message || err}`);
    }

    const source = (rows || []).map((row) => this.normalizeRow(row));
    const dimensions = source.length > 0 ? Object.keys(source[0]) : [];
    return { dimensions, source };
  }

  private formatLocalDate(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async getOrderSummaryData(days = 7): Promise<GoViewChartData> {
    const safeDays = Math.min(90, Math.max(1, Math.floor(Number(days) || 7)));
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (safeDays - 1));
    startDate.setHours(0, 0, 0, 0);

    const [orders, members] = await Promise.all([
      this.prisma.mallOrder.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true, payPrice: true, status: true },
      }),
      this.prisma.memberUser.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
    ]);

    const bucketMap = new Map<
      string,
      { 日期: string; 订单数: number; 交易额元: number; 新增会员数: number }
    >();

    for (let i = 0; i < safeDays; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const dateStr = this.formatLocalDate(d);
      bucketMap.set(dateStr, {
        日期: dateStr,
        订单数: 0,
        交易额元: 0,
        新增会员数: 0,
      });
    }

    for (const order of orders) {
      const key = this.formatLocalDate(new Date(order.createdAt));
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.订单数 += 1;
        if (
          order.status !== MallOrderStatus.UNPAID &&
          order.status !== MallOrderStatus.CANCELLED
        ) {
          bucket.交易额元 = Number(
            (bucket.交易额元 + Number(order.payPrice || 0) / 100).toFixed(2),
          );
        }
      }
    }

    for (const member of members) {
      const key = this.formatLocalDate(new Date(member.createdAt));
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.新增会员数 += 1;
      }
    }

    return {
      dimensions: ['日期', '订单数', '交易额元', '新增会员数'],
      source: Array.from(bucketMap.values()),
    };
  }
}
