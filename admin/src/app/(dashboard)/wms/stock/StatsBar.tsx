'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Col, Row, Statistic } from 'antd';
import {
  AppstoreOutlined,
  DownloadOutlined,
  HomeOutlined,
  InboxOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { WmsStatisticsSummary } from './types';

interface Props {
  refreshKey: number;
}

export const StatsBar: React.FC<Props> = ({ refreshKey }) => {
  const [stats, setStats] = useState<WmsStatisticsSummary>({
    warehouseCount: 0,
    itemCount: 0,
    totalInventoryQty: 0,
    completedReceiptOrders: 0,
    completedShipmentOrders: 0,
  });

  const loadStats = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/wms/statistics/summary');
      if (res.data && typeof res.data === 'object') {
        setStats(res.data);
      }
    } catch {
      // 无统计权限或异常时静默降级，避免影响库存查询主流程
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshKey]);

  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
      <Col flex="1 1 180px">
        <Card size="small">
          <Statistic title="仓库总数" value={stats.warehouseCount} prefix={<HomeOutlined style={{ color: '#1677ff' }} />} />
        </Card>
      </Col>
      <Col flex="1 1 180px">
        <Card size="small">
          <Statistic title="货品总数" value={stats.itemCount} prefix={<AppstoreOutlined style={{ color: '#722ed1' }} />} />
        </Card>
      </Col>
      <Col flex="1 1 180px">
        <Card size="small">
          <Statistic title="实时库存总量" value={stats.totalInventoryQty} prefix={<InboxOutlined style={{ color: '#13c2c2' }} />} />
        </Card>
      </Col>
      <Col flex="1 1 180px">
        <Card size="small">
          <Statistic title="已完成入库单" value={stats.completedReceiptOrders} prefix={<DownloadOutlined style={{ color: '#52c41a' }} />} />
        </Card>
      </Col>
      <Col flex="1 1 180px">
        <Card size="small">
          <Statistic title="已完成出库单" value={stats.completedShipmentOrders} prefix={<UploadOutlined style={{ color: '#fa541c' }} />} />
        </Card>
      </Col>
    </Row>
  );
};
