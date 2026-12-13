'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Table, Tag } from 'antd';
import { CheckOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, StopOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import {
  ORDER_STATUS_MAP,
  ORDER_STATUS_OPTIONS,
  ORDER_TYPE_MAP,
  ORDER_TYPE_OPTIONS,
  SimpleMerchant,
  SimpleWarehouse,
  WmsOrder,
  WmsOrderType,
  formatDateTime,
  formatYuan,
  getBizTypeLabel,
} from './types';

interface Props {
  active: boolean;
  fixedOrderType?: WmsOrderType;
  refreshKey: number;
  actingId: number | null;
  warehouses: SimpleWarehouse[];
  merchants: SimpleMerchant[];
  onOpenCreate: (presetType?: WmsOrderType) => void;
  onInspect: (order: WmsOrder) => void;
  onExecute: (id: number) => void;
  onVoid: (id: number) => void;
}

export const OrderTableTab: React.FC<Props> = ({
  active,
  fixedOrderType,
  refreshKey,
  actingId,
  warehouses,
  merchants,
  onOpenCreate,
  onInspect,
  onExecute,
  onVoid,
}) => {
  const { message } = App.useApp();
  const [list, setList] = useState<WmsOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [orderNoDraft, setOrderNoDraft] = useState('');
  const [filters, setFilters] = useState<{
    orderNo?: string;
    orderType?: WmsOrderType;
    warehouseId?: number;
    status?: number;
  }>({});

  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.warehouseName])), [warehouses]);
  const merchantMap = useMemo(() => new Map(merchants.map((m) => [m.id, m.merchantName])), [merchants]);
  const warehouseOpts = useMemo(
    () => warehouses.map((w) => ({ label: `${w.warehouseName}（${w.warehouseCode}）`, value: w.id })),
    [warehouses],
  );

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.orderNo) params.orderNo = filters.orderNo;
      const effectiveType = fixedOrderType || filters.orderType;
      if (effectiveType) params.orderType = effectiveType;
      if (filters.warehouseId !== undefined) params.warehouseId = filters.warehouseId;
      if (filters.status !== undefined) params.status = filters.status;
      const res = await axiosInstance.get('/wms/order/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载作业单据失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, fixedOrderType, filters, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList, refreshKey]);

  const triggerSearch = () => {
    setPage(1);
    setFilters((p) => ({ ...p, orderNo: orderNoDraft.trim() || undefined }));
  };

  const columns: ColumnsType<WmsOrder> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    { title: '单据编号', dataIndex: 'orderNo', width: 175 },
    {
      title: '类型 / 业务',
      key: 'type',
      width: 170,
      render: (_, r) => {
        const info = ORDER_TYPE_MAP[r.orderType] || { label: r.orderType, color: 'default' };
        return <Space size={4}><Tag color={info.color}>{info.label}</Tag><span>{getBizTypeLabel(r.orderType, r.bizType)}</span></Space>;
      },
    },
    {
      title: fixedOrderType === 'MOVEMENT' ? '源仓库' : '作业仓库',
      dataIndex: 'warehouseId',
      width: 140,
      render: (id: number) => warehouseMap.get(id) || `仓库 #${id}`,
    },
    ...(fixedOrderType === 'MOVEMENT' || !fixedOrderType
      ? [{ title: '目标仓库', dataIndex: 'toWarehouseId', width: 140, render: (id?: number | null) => (id ? warehouseMap.get(id) || `仓库 #${id}` : '-') }]
      : []),
    ...(fixedOrderType === 'RECEIPT' || fixedOrderType === 'SHIPMENT' || !fixedOrderType
      ? [{ title: '往来单位', dataIndex: 'merchantId', width: 140, render: (id?: number | null) => (id ? merchantMap.get(id) || `#${id}` : '-') }]
      : []),
    { title: '总数量', dataIndex: 'totalQty', width: 85 },
    { title: '总金额', dataIndex: 'totalAmount', width: 110, render: formatYuan },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: number) => {
        const info = ORDER_STATUS_MAP[s] || { label: String(s), color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    { title: '创建时间', dataIndex: 'createdAt', width: 165, render: formatDateTime },
    {
      title: '操作',
      key: 'action',
      width: 215,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onInspect(r)}>详情</Button>
          {r.status === 0 && (
            <>
              <Popconfirm title="确认执行过账？过账后实时调整库存并写入流水。" onConfirm={() => onExecute(r.id)}>
                <Button type="link" size="small" icon={<CheckOutlined />} loading={actingId === r.id}>过账</Button>
              </Popconfirm>
              <Popconfirm title="确认作废该待执行单据？" onConfirm={() => onVoid(r.id)}>
                <Button type="link" size="small" danger icon={<StopOutlined />} loading={actingId === r.id}>作废</Button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  const createLabel = fixedOrderType ? `新建${ORDER_TYPE_MAP[fixedOrderType].label}` : '新建作业单据';

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="单据编号" style={{ width: 190 }} value={orderNoDraft} onChange={(e) => setOrderNoDraft(e.target.value)} onPressEnter={triggerSearch} />
        {!fixedOrderType && (
          <Select allowClear placeholder="单据类型" style={{ width: 120 }} options={ORDER_TYPE_OPTIONS} value={filters.orderType} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, orderType: v })); }} />
        )}
        <Select allowClear showSearch optionFilterProp="label" placeholder="作业仓库" style={{ width: 200 }} options={warehouseOpts} value={filters.warehouseId} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, warehouseId: v })); }} />
        <Select allowClear placeholder="单据状态" style={{ width: 120 }} options={ORDER_STATUS_OPTIONS} value={filters.status} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, status: v })); }} />
        <Button type="primary" icon={<SearchOutlined />} onClick={triggerSearch}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => onOpenCreate(fixedOrderType)}>{createLabel}</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1280 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 张单据`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
    </>
  );
};
