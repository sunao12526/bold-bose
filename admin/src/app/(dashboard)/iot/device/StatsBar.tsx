'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Col, Row, Statistic } from 'antd';
import {
  AlertOutlined,
  CheckCircleOutlined,
  ClusterOutlined,
  DisconnectOutlined,
  HddOutlined,
  MessageOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { IotStatisticsSummary } from './types';

interface Props {
  refreshKey: number;
}

export const StatsBar: React.FC<Props> = ({ refreshKey }) => {
  const [stats, setStats] = useState<IotStatisticsSummary>({
    productCount: 0,
    deviceCount: 0,
    onlineDeviceCount: 0,
    offlineDeviceCount: 0,
    unhandledAlertCount: 0,
    messageCount: 0,
  });

  const loadStats = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/iot/statistics/summary');
      if (res.data && typeof res.data === 'object') {
        setStats(res.data);
      }
    } catch {
      // 统计卡片无权限或异常时静默降级，避免阻塞设备管理主流程
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshKey]);

  const onlineRate =
    stats.deviceCount > 0
      ? `${((stats.onlineDeviceCount / stats.deviceCount) * 100).toFixed(1)}%`
      : '0.0%';

  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
      <Col xs={12} sm={8} lg={4}>
        <Card size="small">
          <Statistic title="产品总数" value={stats.productCount} prefix={<ClusterOutlined />} />
        </Card>
      </Col>
      <Col xs={12} sm={8} lg={4}>
        <Card size="small">
          <Statistic title="设备总数" value={stats.deviceCount} prefix={<HddOutlined />} />
        </Card>
      </Col>
      <Col xs={12} sm={8} lg={4}>
        <Card size="small">
          <Statistic
            title="在线设备"
            value={stats.onlineDeviceCount}
            suffix={<span style={{ fontSize: 12, color: '#52c41a' }}>({onlineRate})</span>}
            prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
          />
        </Card>
      </Col>
      <Col xs={12} sm={8} lg={4}>
        <Card size="small">
          <Statistic
            title="离线设备"
            value={stats.offlineDeviceCount}
            prefix={<DisconnectOutlined style={{ color: '#ff4d4f' }} />}
          />
        </Card>
      </Col>
      <Col xs={12} sm={8} lg={4}>
        <Card size="small">
          <Statistic
            title="未处理告警"
            value={stats.unhandledAlertCount}
            prefix={<AlertOutlined style={{ color: stats.unhandledAlertCount > 0 ? '#fa8c16' : undefined }} />}
          />
        </Card>
      </Col>
      <Col xs={12} sm={8} lg={4}>
        <Card size="small">
          <Statistic title="通信消息数" value={stats.messageCount} prefix={<MessageOutlined />} />
        </Card>
      </Col>
    </Row>
  );
};
