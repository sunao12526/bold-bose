'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SimpleDevice, SimpleProduct } from './types';
import { AlertConfigTab } from './AlertConfigTab';
import { AlertRecordTab } from './AlertRecordTab';

export default function IotAlertPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('config');
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [devices, setDevices] = useState<SimpleDevice[]>([]);

  const loadBase = useCallback(async () => {
    try {
      const [pRes, dRes] = await Promise.all([
        axiosInstance.get('/iot/product/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/iot/device/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      setProducts(pRes.data?.items || []);
      setDevices(dRes.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载产品或设备选项失败');
    }
  }, [message]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  return (
    <div style={{ padding: 24 }}>
      <Card title="告警规则与告警记录">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'config',
              label: '告警规则配置',
              children: <AlertConfigTab active={activeKey === 'config'} products={products} />,
            },
            {
              key: 'record',
              label: '告警触发记录',
              children: <AlertRecordTab active={activeKey === 'record'} products={products} devices={devices} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
