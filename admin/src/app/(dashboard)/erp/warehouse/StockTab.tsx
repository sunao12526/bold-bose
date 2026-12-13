'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Select, Space, Table, Tag } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BIZ_TYPE_OPTIONS, ErpStock, ErpStockRecord, SimpleProduct, SimpleWarehouse, bizTypeLabel } from './types';

interface Props {
  active: boolean;
  /** stock：实时库存；record：库存变动流水 */
  mode: 'stock' | 'record';
  products: SimpleProduct[];
  warehouses: SimpleWarehouse[];
}

export const StockTab: React.FC<Props> = ({ active, mode, products, warehouses }) => {
  const { message } = App.useApp();
  const [list, setList] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ productId?: number; warehouseId?: number; bizType?: string }>({});

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);

  const url = mode === 'stock' ? '/erp/stock/page' : '/erp/stock/record-page';

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.productId) params.productId = filters.productId;
      if (filters.warehouseId) params.warehouseId = filters.warehouseId;
      if (mode === 'record' && filters.bizType) params.bizType = filters.bizType;
      const res = await axiosInstance.get(url, { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, mode, url, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const productCol = {
    title: '产品',
    dataIndex: 'productId',
    render: (id: number) => {
      const p = productMap.get(id);
      return p ? `${p.name}（${p.barCode}）` : `#${id}`;
    },
  };
  const warehouseCol = {
    title: '仓库',
    dataIndex: 'warehouseId',
    width: 140,
    render: (id: number) => warehouseMap.get(id) || `#${id}`,
  };

  const stockColumns: ColumnsType<ErpStock> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    productCol,
    warehouseCol,
    {
      title: '库存数量',
      dataIndex: 'count',
      width: 120,
      render: (c: number) => <span style={{ fontWeight: 600, color: c <= 0 ? '#cf1322' : undefined }}>{c}</span>,
    },
    { title: '更新时间', dataIndex: 'updatedAt', width: 170, render: (t: string) => (t ? dayjs(t).format('YYYY-MM-DD HH:mm:ss') : '-') },
  ];

  const recordColumns: ColumnsType<ErpStockRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    productCol,
    warehouseCol,
    { title: '业务类型', dataIndex: 'bizType', width: 170, render: (t: string) => <Tag color="blue">{bizTypeLabel(t)}</Tag> },
    { title: '业务单号', dataIndex: 'bizNo', width: 190 },
    {
      title: '变动数量',
      dataIndex: 'count',
      width: 100,
      render: (c: number) => <span style={{ fontWeight: 600, color: c >= 0 ? '#389e0d' : '#cf1322' }}>{c > 0 ? `+${c}` : c}</span>,
    },
    { title: '变动后库存', dataIndex: 'totalCount', width: 110 },
    { title: '时间', dataIndex: 'createdAt', width: 170, render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss') },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          allowClear showSearch optionFilterProp="label" placeholder="产品" style={{ width: 220 }}
          options={products.map((p) => ({ label: `${p.name}（${p.barCode}）`, value: p.id }))}
          value={filters.productId}
          onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, productId: v })); }}
        />
        <Select
          allowClear placeholder="仓库" style={{ width: 160 }}
          options={warehouses.map((w) => ({ label: w.name, value: w.id }))}
          value={filters.warehouseId}
          onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, warehouseId: v })); }}
        />
        {mode === 'record' && (
          <Select
            allowClear showSearch optionFilterProp="label" placeholder="业务类型" style={{ width: 200 }}
            options={BIZ_TYPE_OPTIONS}
            value={filters.bizType}
            onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, bizType: v })); }}
          />
        )}
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        columns={(mode === 'stock' ? stockColumns : recordColumns) as ColumnsType<any>}
        dataSource={list}
        scroll={{ x: 900 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
    </>
  );
};
