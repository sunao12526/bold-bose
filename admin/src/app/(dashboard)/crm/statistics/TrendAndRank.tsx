'use client';

import React, { useMemo, useState } from 'react';
import { Card, Col, DatePicker, Empty, Row, Segmented, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { Dayjs } from 'dayjs';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ApprovedContractItem,
  ApprovedReceivableItem,
  MonthlyTrendItem,
  OwnerRankItem,
  fmtYuan,
  pct,
  yuan,
} from './types';

type PeriodKey = '6m' | '12m' | 'all';

interface Props {
  contracts: ApprovedContractItem[];
  receivables: ApprovedReceivableItem[];
  loading: boolean;
}

export const TrendAndRank: React.FC<Props> = ({ contracts, receivables, loading }) => {
  const [period, setPeriod] = useState<PeriodKey>('6m');
  const [customRange, setCustomRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);

  const [startDate, endDate] = useMemo<[Dayjs | null, Dayjs | null]>(() => {
    if (customRange && customRange[0] && customRange[1]) {
      return [customRange[0].startOf('day'), customRange[1].endOf('day')];
    }
    if (period === '6m') return [dayjs().subtract(5, 'month').startOf('month'), dayjs().endOf('day')];
    if (period === '12m') return [dayjs().subtract(11, 'month').startOf('month'), dayjs().endOf('day')];
    return [null, null];
  }, [period, customRange]);

  const inRange = (dateStr: string) => {
    const d = dayjs(dateStr);
    if (!d.isValid()) return false;
    if (startDate && d.isBefore(startDate)) return false;
    if (endDate && d.isAfter(endDate)) return false;
    return true;
  };

  const trendData = useMemo<MonthlyTrendItem[]>(() => {
    const map = new Map<string, { contractFen: number; receivableFen: number }>();
    if (period !== 'all' && !customRange) {
      const months = period === '6m' ? 6 : 12;
      for (let i = months - 1; i >= 0; i--) {
        map.set(dayjs().subtract(i, 'month').format('YYYY-MM'), { contractFen: 0, receivableFen: 0 });
      }
    }
    contracts.forEach((c) => {
      if (!inRange(c.orderDate)) return;
      const key = dayjs(c.orderDate).format('YYYY-MM');
      const cur = map.get(key) ?? { contractFen: 0, receivableFen: 0 };
      cur.contractFen += c.totalPrice ?? 0;
      map.set(key, cur);
    });
    receivables.forEach((r) => {
      if (!inRange(r.returnTime)) return;
      const key = dayjs(r.returnTime).format('YYYY-MM');
      const cur = map.get(key) ?? { contractFen: 0, receivableFen: 0 };
      cur.receivableFen += r.price ?? 0;
      map.set(key, cur);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({
        month,
        contractAmount: yuan(v.contractFen),
        receivableAmount: yuan(v.receivableFen),
      }));
  }, [contracts, receivables, period, customRange, startDate, endDate]);

  const rankData = useMemo<OwnerRankItem[]>(() => {
    const map = new Map<number, OwnerRankItem>();
    const ensure = (id: number) => {
      let item = map.get(id);
      if (!item) {
        item = { ownerUserId: id, contractCount: 0, contractAmount: 0, receivableCount: 0, receivableAmount: 0, returnRate: 0 };
        map.set(id, item);
      }
      return item;
    };
    contracts.forEach((c) => {
      if (!inRange(c.orderDate)) return;
      const it = ensure(c.ownerUserId);
      it.contractCount += 1;
      it.contractAmount += c.totalPrice ?? 0;
    });
    receivables.forEach((r) => {
      if (!inRange(r.returnTime)) return;
      const it = ensure(r.ownerUserId);
      it.receivableCount += 1;
      it.receivableAmount += r.price ?? 0;
    });
    return Array.from(map.values())
      .map((it) => ({ ...it, returnRate: pct(it.receivableAmount, it.contractAmount) }))
      .sort((a, b) => b.contractAmount - a.contractAmount || b.receivableAmount - a.receivableAmount);
  }, [contracts, receivables, startDate, endDate]);

  const columns: ColumnsType<OwnerRankItem> = [
    {
      title: '排名',
      width: 65,
      render: (_, __, idx) => (
        <Tag color={idx === 0 ? 'gold' : idx === 1 ? 'blue' : idx === 2 ? 'cyan' : 'default'}>
          #{idx + 1}
        </Tag>
      ),
    },
    { title: '负责人', dataIndex: 'ownerUserId', render: (v: number) => `用户 #${v}` },
    { title: '合同数', dataIndex: 'contractCount', align: 'right', width: 80 },
    {
      title: '签约金额',
      dataIndex: 'contractAmount',
      align: 'right',
      render: (v: number) => <b style={{ color: '#cf1322' }}>{fmtYuan(v)}</b>,
    },
    { title: '回款笔数', dataIndex: 'receivableCount', align: 'right', width: 90 },
    {
      title: '回款金额',
      dataIndex: 'receivableAmount',
      align: 'right',
      render: (v: number) => <b style={{ color: '#389e0d' }}>{fmtYuan(v)}</b>,
    },
    { title: '回款率', dataIndex: 'returnRate', align: 'right', width: 85, render: (v: number) => `${v}%` },
  ];

  const filterBar = (
    <Space wrap size={8}>
      <Segmented
        size="small"
        value={period}
        onChange={(v) => {
          setPeriod(v as PeriodKey);
          setCustomRange(null);
        }}
        options={[
          { label: '近 6 个月', value: '6m' },
          { label: '近 12 个月', value: '12m' },
          { label: '全部', value: 'all' },
        ]}
      />
      <DatePicker.RangePicker
        size="small"
        value={customRange}
        onChange={(vals) => setCustomRange(vals)}
        placeholder={['开始日期', '结束日期']}
      />
    </Space>
  );

  return (
    <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
      <Col xs={24} lg={13}>
        <Card title="月度业绩趋势（元）" extra={filterBar} variant="borderless" loading={loading} style={{ borderRadius: 8 }}>
          <div style={{ height: 320 }}>
            {trendData.length === 0 ? (
              <Empty description="所选时间范围内暂无已通过合同或回款" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(v, n) => [`¥${Number(v).toLocaleString('zh-CN')}`, String(n)]} />
                  <Legend />
                  <Area type="monotone" dataKey="contractAmount" name="合同金额" stroke="#1677ff" fill="#bae0ff" fillOpacity={0.5} />
                  <Area type="monotone" dataKey="receivableAmount" name="回款金额" stroke="#52c41a" fill="#b7eb8f" fillOpacity={0.5} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <div style={{ marginTop: 8, color: '#8c8c8c', fontSize: 12 }}>
            * 月度趋势与排行榜基于最近 100 条审批通过的合同与回款记录按所选日期范围聚合。
          </div>
        </Card>
      </Col>
      <Col xs={24} lg={11}>
        <Card title="销售业绩排行榜" variant="borderless" loading={loading} style={{ borderRadius: 8, height: '100%' }}>
          <Table<OwnerRankItem>
            rowKey="ownerUserId"
            size="small"
            columns={columns}
            dataSource={rankData}
            pagination={{ pageSize: 6, hideOnSinglePage: true }}
            locale={{ emptyText: '暂无业绩排行数据' }}
          />
        </Card>
      </Col>
    </Row>
  );
};
