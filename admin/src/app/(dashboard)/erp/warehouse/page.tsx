'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SimpleProduct, SimpleWarehouse } from './types';
import { WarehouseTab } from './WarehouseTab';
import { StockTab } from './StockTab';
import { StockOrderTab } from './StockOrderTab';

export default function ErpWarehousePage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('warehouse');
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [warehouses, setWarehouses] = useState<SimpleWarehouse[]>([]);

  const loadRefs = useCallback(async () => {
    try {
      const [pRes, wRes] = await Promise.all([
        axiosInstance.get('/erp/product/simple-list'),
        axiosInstance.get('/erp/warehouse/simple-list'),
      ]);
      setProducts(Array.isArray(pRes.data) ? pRes.data : []);
      setWarehouses(Array.isArray(wRes.data) ? wRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载产品/仓库基础数据失败');
    }
  }, [message]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  return (
    <div style={{ padding: 24 }}>
      <Card title="仓库与库存管理">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'warehouse',
              label: '仓库管理',
              children: <WarehouseTab active={activeKey === 'warehouse'} onChanged={loadRefs} />,
            },
            {
              key: 'stock',
              label: '实时库存',
              children: <StockTab active={activeKey === 'stock'} mode="stock" products={products} warehouses={warehouses} />,
            },
            {
              key: 'record',
              label: '库存变动流水',
              children: <StockTab active={activeKey === 'record'} mode="record" products={products} warehouses={warehouses} />,
            },
            {
              key: 'order',
              label: '库存单据（出入库/调拨/盘点）',
              children: <StockOrderTab active={activeKey === 'order'} products={products} warehouses={warehouses} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
