'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SimpleItem, SimpleWarehouse } from './types';
import { StatsBar } from './StatsBar';
import { InventoryTab } from './InventoryTab';
import { HistoryTab } from './HistoryTab';

export default function WmsStockPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('inventory');
  const [warehouses, setWarehouses] = useState<SimpleWarehouse[]>([]);
  const [items, setItems] = useState<SimpleItem[]>([]);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
  const [historyPreset, setHistoryPreset] = useState<{
    warehouseId?: number;
    itemId?: number;
    seq: number;
  }>({ seq: 0 });

  const loadBaseRefs = useCallback(async () => {
    try {
      const [wRes, iRes] = await Promise.all([
        axiosInstance.get('/wms/warehouse/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/wms/item/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      setWarehouses(Array.isArray(wRes.data?.items) ? wRes.data.items : []);
      setItems(Array.isArray(iRes.data?.items) ? iRes.data.items : []);
    } catch (err: any) {
      message.error(err?.message || '加载仓库或货品基础数据失败');
    }
  }, [message]);

  useEffect(() => {
    loadBaseRefs();
  }, [loadBaseRefs]);

  const handleInspectHistory = (warehouseId: number, itemId: number) => {
    setHistoryPreset((prev) => ({ warehouseId, itemId, seq: prev.seq + 1 }));
    setActiveKey('history');
  };

  return (
    <div style={{ padding: 24 }}>
      <StatsBar refreshKey={statsRefreshKey} />
      <Card title="实时库存与变动流水">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'inventory',
              label: '实时库存查询与预警',
              children: (
                <InventoryTab
                  active={activeKey === 'inventory'}
                  warehouses={warehouses}
                  items={items}
                  onInspectHistory={handleInspectHistory}
                  onRefreshAll={() => setStatsRefreshKey((k) => k + 1)}
                />
              ),
            },
            {
              key: 'history',
              label: '库存变动流水',
              children: (
                <HistoryTab
                  active={activeKey === 'history'}
                  warehouses={warehouses}
                  items={items}
                  presetFilter={historyPreset}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
