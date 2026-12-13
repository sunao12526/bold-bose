'use client';

import React from 'react';
import { Card, Col, Empty, Row } from 'antd';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatSummary, fmtYuan, pct, yuan } from './types';

const COLORS = ['#1677ff', '#13c2c2', '#52c41a', '#faad14', '#f5222d'];

const ChartCard: React.FC<{ title: string; children: React.ReactNode; loading: boolean }> = ({ title, children, loading }) => (
  <Card title={title} variant="borderless" loading={loading} style={{ borderRadius: 8 }}>
    <div style={{ height: 320 }}>{children}</div>
  </Card>
);

export const StatCharts: React.FC<{ data: StatSummary; loading: boolean }> = ({ data, loading }) => {
  // 业务漏斗：各环节规模（线索 → 客户 → 商机 → 赢单商机 → 成交客户）
  const funnel = [
    { name: '线索总数', value: data.clueTotal },
    { name: '客户总数', value: data.customerTotal },
    { name: '商机总数', value: data.businessTotal },
    { name: '赢单商机', value: data.wonBusinessTotal },
    { name: '成交客户', value: data.dealCustomerTotal },
  ].map((d, i) => ({ ...d, fill: COLORS[i % COLORS.length] }));

  // 三组「总量 vs 转化量」对比
  const conversion = [
    { name: '线索转化', 总量: data.clueTotal, 转化: data.clueTransformed, rate: pct(data.clueTransformed, data.clueTotal) },
    { name: '客户成交', 总量: data.customerTotal, 转化: data.dealCustomerTotal, rate: pct(data.dealCustomerTotal, data.customerTotal) },
    { name: '商机赢单', 总量: data.businessTotal, 转化: data.wonBusinessTotal, rate: pct(data.wonBusinessTotal, data.businessTotal) },
  ];

  const pending = Math.max(0, data.contractTotalPrice - data.receivableTotalPrice);
  const money = [
    { name: '已回款', value: yuan(data.receivableTotalPrice) },
    { name: '待回款', value: yuan(pending) },
  ];
  const noMoney = data.contractTotalPrice <= 0 && data.receivableTotalPrice <= 0;
  const noFunnel = funnel.every((f) => f.value === 0);

  return (
    <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
      <Col xs={24} lg={8}>
        <ChartCard title="客户转化漏斗" loading={loading}>
          {noFunnel ? (
            <Empty description="暂无数据" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <FunnelChart>
                <Tooltip />
                <Funnel dataKey="value" data={funnel} isAnimationActive>
                  <LabelList position="right" fill="#262626" stroke="none" dataKey="name" />
                  <LabelList position="center" fill="#fff" stroke="none" dataKey="value" />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </Col>
      <Col xs={24} lg={8}>
        <ChartCard title="转化对比（总量 vs 转化量）" loading={loading}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={conversion}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip
                formatter={(v, n) => [String(v), String(n)]}
                labelFormatter={(label) => {
                  const r = conversion.find((c) => c.name === label);
                  return `${label}（转化率 ${r?.rate ?? 0}%）`;
                }}
              />
              <Legend />
              <Bar dataKey="总量" fill="#91caff" radius={[4, 4, 0, 0]} />
              <Bar dataKey="转化" fill="#1677ff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </Col>
      <Col xs={24} lg={8}>
        <ChartCard title={`回款进度（合同 ${fmtYuan(data.contractTotalPrice)}）`} loading={loading}>
          {noMoney ? (
            <Empty description="暂无已通过的合同与回款" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip formatter={(v) => `¥${Number(v).toLocaleString('zh-CN')}`} />
                <Legend />
                <Pie data={money} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} label>
                  <Cell fill="#52c41a" />
                  <Cell fill="#faad14" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </Col>
    </Row>
  );
};
