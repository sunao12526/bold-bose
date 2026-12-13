'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Select, Space, Table, Tag } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import {
  ORDER_TYPE_MAP,
  SimpleItem,
  SimpleWarehouse,
  WmsInventoryHistory,
  formatDateTime,
} from './types';

interface Props {
  active: boolean;
  warehouses: SimpleWarehouse[];
  items: SimpleItem[];
  presetFilter?: { warehouseId?: number; itemId?: number; seq: number };
}

export const HistoryTab: React.FC<Props> = ({ active, warehouses, items, presetFilter }) => {
  const { message } = App.useApp();
  const [list, setList] = useState<WmsInventoryHistory[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [warehouseId, setWarehouseId] = useState<number | undefined>();
  const [itemId, setItemId] = useState<number | undefined>();

  useEffect(() => {
    if (presetFilter && presetFilter.seq > 0) {
      setPage(1);
      setWarehouseId(presetFilter.warehouseId);
      setItemId(presetFilter.itemId);
    }
  }, [presetFilter]);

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
      const res = await axiosInstance.get('/wms/inventory/history-page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载库存流水失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, warehouseId, itemId, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const columns: ColumnsType<WmsInventoryHistory> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '关联单号', dataIndex: 'orderNo', width: 170 },
    {
      title: '单据类型',
      dataIndex: 'orderType',
      width: 100,
      render: (t: string) => {
        const info = ORDER_TYPE_MAP[t] || { label: t, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '所属仓库',
      dataIndex: 'warehouseId',
      width: 170,
      render: (id: number) => {
        const w = warehouseMap.get(id);
        return w ? `${w.warehouseName}（${w.warehouseCode}）` : `仓库 #${id}`;
      },
    },
    {
      title: '货品信息',
      dataIndex: 'itemId',
      width: 210,
      render: (id: number) => {
        const it = itemMap.get(id);
        return it ? `${it.itemName}（${it.itemCode}）` : `货品 #${id}`;
      },
    },
    { title: 'SKU 编码', dataIndex: 'skuCode', width: 120, render: (v?: string) => v || '-' },
    {
      title: '变动数量',
      dataIndex: 'deltaQty',
      width: 100,
      render: (delta: number) => (
        <span style={{ fontWeight: 600, color: delta >= 0 ? '#389e0d' : '#cf1322' }}>
          {delta >= 0 ? `+${delta}` : delta}
        </span>
      ),
    },
    { title: '变动后结存', dataIndex: 'afterQty', width: 110 },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '发生时间', dataIndex: 'createdAt', width: 170, render: formatDateTime },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select allowClear showSearch optionFilterProp="label" placeholder="筛选仓库" style={{ width: 220 }} options={warehouseOpts} value={warehouseId} onChange={(v) => { setPage(1); setWarehouseId(v); }} />
        <Select allowClear showSearch optionFilterProp="label" placeholder="筛选货品" style={{ width: 240 }} options={itemOpts} value={itemId} onChange={(v) => { setPage(1); setItemId(v); }} />
        <Button onClick={() => { setPage(1); setWarehouseId(undefined); setItemId(undefined); }}>重置筛选</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1260 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条流水记录`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
    </>
  );
};
