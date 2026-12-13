'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { IotProductCategory } from './types';
import { ProductTab } from './ProductTab';
import { CategoryTab } from './CategoryTab';

export default function IotProductPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('product');
  const [categories, setCategories] = useState<IotProductCategory[]>([]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/iot/product-category/page', {
        params: { page: 1, pageSize: 100 },
      });
      setCategories(res.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载产品分类下拉失败');
    }
  }, [message]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  return (
    <div style={{ padding: 24 }}>
      <Card title="产品与物模型管理">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'product',
              label: '产品列表与物模型',
              children: <ProductTab active={activeKey === 'product'} categories={categories} />,
            },
            {
              key: 'category',
              label: '产品分类管理',
              children: <CategoryTab active={activeKey === 'category'} onChanged={loadCategories} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
