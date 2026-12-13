'use client';

import React from 'react';
import { Card, Col, Row, Statistic } from 'antd';
import {
  AlertOutlined,
  CheckCircleOutlined,
  ScheduleOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import { MesStatisticsSummary } from './types';

interface Props {
  summary: MesStatisticsSummary | null;
  loading: boolean;
}

export const StatsOverview: React.FC<Props> = ({ summary, loading }) => {
  const passPct = summary ? Number((summary.qcPassRate * 100).toFixed(2)) : 0;

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title="生产工单（生产中 / 已完工 / 总数）"
            value={summary?.producingOrderCount ?? 0}
            prefix={<ScheduleOutlined style={{ color: '#1677ff' }} />}
            suffix={`/ ${summary?.completedOrderCount ?? 0} / ${summary?.workOrderTotal ?? 0}`}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title={`质检综合良率（共 ${summary?.qcTotal ?? 0} 单）`}
            value={passPct}
            precision={2}
            prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
            suffix="%"
            valueStyle={{ color: passPct >= 95 ? '#3f8600' : '#cf1322' }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title="待响应安灯告警"
            value={summary?.pendingAndonCount ?? 0}
            prefix={<AlertOutlined style={{ color: '#ff4d4f' }} />}
            valueStyle={{ color: (summary?.pendingAndonCount ?? 0) > 0 ? '#cf1322' : '#3f8600' }}
            suffix="条"
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title="生产设备台账总数"
            value={summary?.machineryTotal ?? 0}
            prefix={<ToolOutlined style={{ color: '#722ed1' }} />}
            suffix="台"
          />
        </Card>
      </Col>
    </Row>
  );
};
