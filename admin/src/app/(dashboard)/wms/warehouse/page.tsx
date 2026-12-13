'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { WmsItemCategory } from './types';
import { WarehouseTab } from './WarehouseTab';
import { ItemTab } from './ItemTab';
import { CategoryTab } from './CategoryTab';
import { MerchantTab } from './MerchantTab';

export default function WmsWarehousePage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('warehouse');
  const [categories, setCategories] = useState<WmsItemCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    try {
      const res = await axiosInstance.get('/wms/item-category/list');
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载物料分类失败');
    } finally {
      setCategoriesLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  return (
    <div style={{ padding: 24 }}>
      <Card title="仓库与基础资料管理">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'warehouse',
              label: '仓库管理',
              children: <WarehouseTab active={activeKey === 'warehouse'} />,
            },
            {
              key: 'item',
              label: '货品资料 (SKU)',
              children: <ItemTab active={activeKey === 'item'} categories={categories} />,
            },
            {
              key: 'category',
              label: '物料分类',
              children: (
                <CategoryTab
                  categories={categories}
                  loading={categoriesLoading}
                  reload={loadCategories}
                />
              ),
            },
            {
              key: 'merchant',
              label: '往来单位（货主/供应商/客户）',
              children: <MerchantTab active={activeKey === 'merchant'} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
