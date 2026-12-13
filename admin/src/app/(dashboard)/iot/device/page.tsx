'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { IotDeviceGroup, SimpleProduct } from './types';
import { StatsBar } from './StatsBar';
import { DeviceTab } from './DeviceTab';
import { DeviceGroupTab } from './DeviceGroupTab';
import { DeviceMessageTab } from './DeviceMessageTab';

export default function IotDevicePage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('device');
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [groups, setGroups] = useState<IotDeviceGroup[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  const loadBase = useCallback(async () => {
    setGroupsLoading(true);
    try {
      const [pRes, gRes] = await Promise.all([
        axiosInstance.get('/iot/product/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/iot/device-group/list'),
      ]);
      setProducts(pRes.data?.items || []);
      setGroups(Array.isArray(gRes.data) ? gRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载产品或设备分组失败');
    } finally {
      setGroupsLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  return (
    <div style={{ padding: 24 }}>
      <StatsBar refreshKey={statsRefreshKey} />
      <Card title="设备与分组管理">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'device',
              label: '设备列表与影子',
              children: (
                <DeviceTab
                  active={activeKey === 'device'}
                  products={products}
                  groups={groups}
                  onMutated={() => setStatsRefreshKey((k) => k + 1)}
                />
              ),
            },
            {
              key: 'group',
              label: '设备分组',
              children: <DeviceGroupTab groups={groups} loading={groupsLoading} reload={loadBase} />,
            },
            {
              key: 'message',
              label: '上下行通信日志',
              children: <DeviceMessageTab active={activeKey === 'message'} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
