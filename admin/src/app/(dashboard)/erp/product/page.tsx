'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { ErpCategory, ErpUnit } from './types';
import { ProductTab } from './ProductTab';
import { CategoryTab } from './CategoryTab';
import { UnitTab } from './UnitTab';

export default function ErpProductPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('product');
  const [categories, setCategories] = useState<ErpCategory[]>([]);
  const [units, setUnits] = useState<ErpUnit[]>([]);
  const [loading, setLoading] = useState(false);

  // 分类与单位为非分页接口，直接返回数组
  const loadBase = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, uRes] = await Promise.all([
        axiosInstance.get('/erp/product-category/list'),
        axiosInstance.get('/erp/product-unit/list'),
      ]);
      setCategories(Array.isArray(cRes.data) ? cRes.data : []);
      setUnits(Array.isArray(uRes.data) ? uRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载分类/单位失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  return (
    <div style={{ padding: 24 }}>
      <Card title="产品与分类单位">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            { key: 'product', label: '产品管理', children: <ProductTab active={activeKey === 'product'} categories={categories} units={units} /> },
            { key: 'category', label: '产品分类', children: <CategoryTab categories={categories} loading={loading} reload={loadBase} /> },
            { key: 'unit', label: '计量单位', children: <UnitTab units={units} loading={loading} reload={loadBase} /> },
          ]}
        />
      </Card>
    </div>
  );
}
