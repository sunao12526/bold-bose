'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MesItem, MesWorkshop } from './types';
import { WorkshopTab } from './WorkshopTab';
import { WorkstationTab } from './WorkstationTab';
import { ItemTab } from './ItemTab';
import { BomTab } from './BomTab';

export default function MesMasterPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('workshop');
  const [workshops, setWorkshops] = useState<MesWorkshop[]>([]);
  const [workshopLoading, setWorkshopLoading] = useState(false);
  const [items, setItems] = useState<MesItem[]>([]);

  const loadWorkshops = useCallback(async () => {
    setWorkshopLoading(true);
    try {
      const res = await axiosInstance.get('/mes/workshop/list');
      setWorkshops(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载车间列表失败');
    } finally {
      setWorkshopLoading(false);
    }
  }, [message]);

  const loadItems = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/mes/item/page', {
        params: { page: 1, pageSize: 100 },
      });
      setItems(res.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载物料选项失败');
    }
  }, [message]);

  useEffect(() => {
    loadWorkshops();
    loadItems();
  }, [loadWorkshops, loadItems]);

  return (
    <div style={{ padding: 24 }}>
      <Card title="生产基础主数据">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'workshop',
              label: '车间管理',
              children: (
                <WorkshopTab
                  workshops={workshops}
                  loading={workshopLoading}
                  onRefresh={loadWorkshops}
                />
              ),
            },
            {
              key: 'workstation',
              label: '工作站与工序',
              children: (
                <WorkstationTab active={activeKey === 'workstation'} workshops={workshops} />
              ),
            },
            {
              key: 'item',
              label: '物料与产品',
              children: <ItemTab active={activeKey === 'item'} onDataChange={loadItems} />,
            },
            {
              key: 'bom',
              label: 'BOM 物料清单',
              children: <BomTab active={activeKey === 'bom'} items={items} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
