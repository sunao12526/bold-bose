'use client';

import React from 'react';
import { Card, Col, Row, Statistic } from 'antd';
import {
  AuditOutlined,
  PayCircleOutlined,
  TeamOutlined,
  UserDeleteOutlined,
} from '@ant-design/icons';
import { HrmStatisticsSummary } from './types';

interface Props {
  summary: HrmStatisticsSummary | null;
  loading: boolean;
}

export const StatsOverview: React.FC<Props> = ({ summary, loading }) => {
  const totalPayYuan = Number(((summary?.totalActualPay ?? 0) / 100).toFixed(2));
  const pendingLeaves = summary?.pendingLeaveCount ?? 0;

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title={`在职员工（正式 ${summary?.regularCount ?? 0} / 试用 ${summary?.probationCount ?? 0}）`}
            value={summary?.activeEmployeeCount ?? 0}
            prefix={<TeamOutlined style={{ color: '#1677ff' }} />}
            suffix="人"
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title="已离职人数"
            value={summary?.quitCount ?? 0}
            prefix={<UserDeleteOutlined style={{ color: '#8c8c8c' }} />}
            suffix="人"
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title="待审批请假申请"
            value={pendingLeaves}
            prefix={<AuditOutlined style={{ color: pendingLeaves > 0 ? '#fa8c16' : '#52c41a' }} />}
            valueStyle={{ color: pendingLeaves > 0 ? '#d46b08' : '#3f8600' }}
            suffix="条"
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small" loading={loading}>
          <Statistic
            title="累计实发薪资总额"
            value={totalPayYuan}
            precision={2}
            prefix={<PayCircleOutlined style={{ color: '#52c41a' }} />}
            suffix="元"
          />
        </Card>
      </Col>
    </Row>
  );
};
