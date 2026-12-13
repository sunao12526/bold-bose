'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, App, Button, Select, Space, Table, Tag } from 'antd';
import { HistoryOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import {
  LOW_STOCK_THRESHOLD,
  SimpleItem,
  SimpleWarehouse,
  WmsInventory,
  formatDateTime,
} from './types';

interface Props {
  active: boolean;
  warehouses: SimpleWarehouse[];
  items: SimpleItem[];
  onInspectHistory: (warehouseId: number, itemId: number) => void;
  onRefreshAll: () => void;
}

export const InventoryTab: React.FC<Props> = ({
  active,
  warehouses,
  items,
  onInspectHistory,
  onRefreshAll,
}) => {
  const { message } = App.useApp();
  const [list, setList] = useState<WmsInventory[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [warehouseId, setWarehouseId] = useState<number | undefined>();
  const [itemId, setItemId] = useState<number | undefined>();

  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w])), [warehouses]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const warehouseOpts = useMemo(
    () => warehouses.map((w) => ({ label: `${w.warehouseName}（${w.warehouseCode}）`, value: w.id })),
    [warehouses],
  );
  const itemOpts = useMemo(
    () => items.map((i) => ({ label: `${i.itemName}（${i.itemCode}）`, value: i.id })),
    [items],
  );

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (warehouseId !== undefined) params.warehouseId = warehouseId;
      if (itemId !== undefined) params.itemId = itemId;
      const res = await axiosInstance.get('/wms/inventory/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载实时库存失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, warehouseId, itemId, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const warningCount = useMemo(
    () => list.filter((r) => r.quantity <= LOW_STOCK_THRESHOLD).length,
    [list],
  );
  const outOfStockCount = useMemo(() => list.filter((r) => r.quantity <= 0).length, [list]);

  const columns: ColumnsType<WmsInventory> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '所属仓库',
      dataIndex: 'warehouseId',
      width: 180,
      render: (id: number) => {
        const w = warehouseMap.get(id);
        return w ? `${w.warehouseName}（${w.warehouseCode}）` : `仓库 #${id}`;
      },
    },
    {
      title: '货品信息',
      dataIndex: 'itemId',
      width: 220,
      render: (id: number) => {
        const it = itemMap.get(id);
        return it ? `${it.itemName}（${it.itemCode}）` : `货品 #${id}`;
      },
    },
    { title: 'SKU 编码', dataIndex: 'skuCode', width: 130, render: (v?: string) => v || '-' },
    {
      title: '规格 / 单位',
      key: 'spec',
      width: 150,
      render: (_, r) => {
        const it = itemMap.get(r.itemId);
        if (!it) return '-';
        return it.spec ? `${it.spec} / ${it.unit}` : it.unit;
      },
    },
    {
      title: '实时库存',
      dataIndex: 'quantity',
      width: 110,
      render: (q: number, r) => {
        const unit = itemMap.get(r.itemId)?.unit || '';
        const color = q <= 0 ? '#ff4d4f' : q <= LOW_STOCK_THRESHOLD ? '#fa8c16' : '#389e0d';
        return <span style={{ fontWeight: 600, color }}>{q}{unit ? ` ${unit}` : ''}</span>;
      },
    },
    {
      title: '水位状态',
      key: 'alert',
      width: 120,
      render: (_, r) => {
        if (r.quantity <= 0) return <Tag color="red">已缺货</Tag>;
        if (r.quantity <= LOW_STOCK_THRESHOLD) return <Tag color="orange">低库存预警</Tag>;
        return <Tag color="green">库存正常</Tag>;
      },
    },
    { title: '最近更新时间', dataIndex: 'updatedAt', width: 170, render: formatDateTime },
    {
      title: '操作',
      key: 'action',
      width: 110,
      fixed: 'right',
      render: (_, r) => (
        <Button type="link" size="small" icon={<HistoryOutlined />} onClick={() => onInspectHistory(r.warehouseId, r.itemId)}>
          查看流水
        </Button>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select allowClear showSearch optionFilterProp="label" placeholder="筛选仓库" style={{ width: 220 }} options={warehouseOpts} value={warehouseId} onChange={(v) => { setPage(1); setWarehouseId(v); }} />
        <Select allowClear showSearch optionFilterProp="label" placeholder="筛选货品" style={{ width: 240 }} options={itemOpts} value={itemId} onChange={(v) => { setPage(1); setItemId(v); }} />
        <Button icon={<ReloadOutlined />} onClick={() => { fetchList(); onRefreshAll(); }}>刷新</Button>
      </Space>

      {warningCount > 0 && (
        <Alert
          type={outOfStockCount > 0 ? 'error' : 'warning'}
          showIcon
          style={{ marginBottom: 16 }}
          message={`当前页有 ${warningCount} 条库存处于预警水位（≤ ${LOW_STOCK_THRESHOLD}），其中 ${outOfStockCount} 条已缺货，请及时安排入库补货或移库调拨。`}
        />
      )}

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1160 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条库存记录`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
    </>
  );
};
