'use client';

import React from 'react';
import { Card, Col, Row, Statistic } from 'antd';
import {
  AccountBookOutlined,
  ContactsOutlined,
  FileProtectOutlined,
  FlagOutlined,
  FundOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { StatSummary, fmtYuan, pct, yuan } from './types';

const cardStyle: React.CSSProperties = { borderRadius: 8 };

export const StatCards: React.FC<{ data: StatSummary; loading: boolean }> = ({ data, loading }) => {
  const returnRate = pct(data.receivableTotalPrice, data.contractTotalPrice);
  const items: { title: string; node: React.ReactNode }[] = [
    {
      title: '线索总数',
      node: <Statistic title="线索总数" value={data.clueTotal} prefix={<FlagOutlined />} suffix="条" />,
    },
    {
      title: '线索转化率',
      node: (
        <Statistic
          title={`线索转化率（已转化 ${data.clueTransformed}）`}
          value={Number((data.clueTransformRate * 100).toFixed(2))}
          precision={2}
          suffix="%"
          prefix={<FundOutlined />}
          valueStyle={{ color: '#1677ff' }}
        />
      ),
    },
    {
      title: '客户总数',
      node: <Statistic title="客户总数" value={data.customerTotal} prefix={<TeamOutlined />} suffix="个" />,
    },
    {
      title: '公海客户',
      node: <Statistic title="公海客户" value={data.poolCustomerTotal} prefix={<UserAddOutlined />} suffix="个" />,
    },
    {
      title: '成交客户',
      node: (
        <Statistic
          title="成交客户"
          value={data.dealCustomerTotal}
          prefix={<ContactsOutlined />}
          suffix="个"
          valueStyle={{ color: '#389e0d' }}
        />
      ),
    },
    {
      title: '商机总数',
      node: (
        <Statistic
          title={`商机总数（赢单 ${data.wonBusinessTotal}）`}
          value={data.businessTotal}
          prefix={<TrophyOutlined />}
          suffix="个"
        />
      ),
    },
    {
      title: '已通过合同',
      node: (
        <Statistic
          title={`已通过合同（${data.contractCount} 份）`}
          value={yuan(data.contractTotalPrice)}
          precision={2}
          prefix={<FileProtectOutlined />}
          suffix="元"
          valueStyle={{ color: '#cf1322' }}
        />
      ),
    },
    {
      title: '已通过回款',
      node: (
        <Statistic
          title={`已通过回款（${data.receivableCount} 笔 · 回款率 ${returnRate}%）`}
          value={yuan(data.receivableTotalPrice)}
          precision={2}
          prefix={<AccountBookOutlined />}
          suffix="元"
          valueStyle={{ color: '#389e0d' }}
        />
      ),
    },
  ];

  return (
    <Row gutter={[16, 16]}>
      {items.map((it) => (
        <Col key={it.title} xs={24} sm={12} lg={6}>
          <Card variant="borderless" loading={loading} style={cardStyle}>
            {it.node}
          </Card>
        </Col>
      ))}
    </Row>
  );
};

export { fmtYuan };
