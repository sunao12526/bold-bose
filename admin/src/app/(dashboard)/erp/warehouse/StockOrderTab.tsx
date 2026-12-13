'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Descriptions, Form, Input, Modal, Popconfirm, Segmented, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { ErpTradeOrder, STOCK_ORDER_TYPES, SimpleProduct, SimpleWarehouse, bizTypeLabel, fenToYuan, formatYuan, yuanToFen } from './types';
import { StockOrderModal } from './StockOrderModal';

interface Props {
  active: boolean;
  products: SimpleProduct[];
  warehouses: SimpleWarehouse[];
}

export const StockOrderTab: React.FC<Props> = ({ active, products, warehouses }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [orderType, setOrderType] = useState<string>('STOCK_IN');
  const [list, setList] = useState<ErpTradeOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [noDraft, setNoDraft] = useState('');
  const [filters, setFilters] = useState<{ no?: string; status?: number }>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ErpTradeOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<ErpTradeOrder | null>(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, `${p.name}（${p.barCode}）`])), [products]);
  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);
  const defaultWhId = useMemo(() => warehouses.find((w) => w.defaultStatus)?.id ?? warehouses[0]?.id, [warehouses]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize, type: orderType };
      if (filters.no) params.no = filters.no;
      if (filters.status !== undefined) params.status = filters.status;
      const res = await axiosInstance.get('/erp/trade-order/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载库存单据失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, orderType, filters, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const openModal = (record?: ErpTradeOrder) => {
    setEditing(record || null);
    form.resetFields();
    if (record) {
      form.setFieldsValue({
        type: record.type,
        no: record.no,
        orderTime: dayjs(record.orderTime),
        otherPrice: fenToYuan(record.otherPrice),
        remark: record.remark ?? undefined,
        items: (Array.isArray(record.items) ? record.items : []).map((it) => ({
          productId: it.productId,
          warehouseId: it.warehouseId,
          toWarehouseId: it.toWarehouseId,
          count: it.count,
          productPrice: fenToYuan(it.productPrice),
          remark: it.remark,
        })),
      });
    } else {
      form.setFieldsValue({
        type: orderType,
        orderTime: dayjs(),
        otherPrice: 0,
        items: [{ warehouseId: defaultWhId, count: 1, productPrice: 0 }],
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const v = await form.validateFields();
      const payload: Record<string, unknown> = {
        type: v.type,
        orderTime: v.orderTime.toISOString(),
        otherPrice: yuanToFen(v.otherPrice),
        remark: v.remark || null,
        items: (v.items || []).map((it: any) => ({
          productId: it.productId,
          warehouseId: it.warehouseId,
          ...(v.type === 'STOCK_MOVE' ? { toWarehouseId: it.toWarehouseId } : {}),
          count: it.count,
          productPrice: yuanToFen(it.productPrice),
          ...(it.remark ? { remark: it.remark } : {}),
        })),
      };
      if (v.no?.trim()) payload.no = v.no.trim();
      setSaving(true);
      if (editing) await axiosInstance.put(`/erp/trade-order/${editing.id}`, payload);
      else await axiosInstance.post('/erp/trade-order', payload);
      message.success(editing ? '单据已更新' : '单据已创建');
      setModalOpen(false);
      fetchList();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (id: number, target: number) => {
    try {
      await axiosInstance.put(`/erp/trade-order/${id}/status`, { status: target });
      message.success(target === 20 ? '审核通过，已联动库存' : '已反审核并回滚库存');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '状态变更失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/erp/trade-order/${id}`);
      message.success('已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const openDetail = async (id: number) => {
    try {
      const res = await axiosInstance.get(`/erp/trade-order/${id}`);
      setDetail(res.data);
    } catch (err: any) {
      message.error(err?.message || '获取单据详情失败');
    }
  };

  const columns: ColumnsType<ErpTradeOrder> = [
    { title: '单号', dataIndex: 'no', width: 180 },
    { title: '单据日期', dataIndex: 'orderTime', width: 165, render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm') },
    { title: '合计数量', dataIndex: 'totalCount', width: 95 },
    { title: '其它费用', dataIndex: 'otherPrice', width: 100, render: formatYuan },
    { title: '总金额', dataIndex: 'totalPrice', width: 110, render: formatYuan },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: number) => <Tag color={s === 20 ? 'green' : 'orange'}>{s === 20 ? '已审核' : '未审核'}</Tag>,
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v: string) => v || '-' },
    {
      title: '操作',
      key: 'action',
      width: 220,
      fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button type="link" size="small" onClick={() => openDetail(r.id)}>详情</Button>
          {r.status === 10 ? (
            <>
              <Button type="link" size="small" onClick={() => openModal(r)}>编辑</Button>
              <Popconfirm title="审核后将实时变更库存，确认通过？" onConfirm={() => handleStatus(r.id, 20)}>
                <Button type="link" size="small">审核</Button>
              </Popconfirm>
              <Popconfirm title="确认删除该未审核单据？" onConfirm={() => handleDelete(r.id)}>
                <Button type="link" size="small" danger>删除</Button>
              </Popconfirm>
            </>
          ) : (
            <Popconfirm title="反审核将自动回滚库存，确认执行？" onConfirm={() => handleStatus(r.id, 10)}>
              <Button type="link" size="small" danger>反审核</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Segmented options={STOCK_ORDER_TYPES} value={orderType} onChange={(v) => { setOrderType(String(v)); setPage(1); }} />
      </div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="单据编号" style={{ width: 180 }} value={noDraft} onChange={(e) => setNoDraft(e.target.value)} onPressEnter={() => { setPage(1); setFilters((p) => ({ ...p, no: noDraft })); }} />
        <Select allowClear placeholder="审核状态" style={{ width: 130 }} value={filters.status} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, status: v })); }} options={[{ label: '未审核', value: 10 }, { label: '已审核', value: 20 }]} />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); setFilters((p) => ({ ...p, no: noDraft })); }}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增{bizTypeLabel(orderType)}单</Button>
      </Space>
      <Table rowKey="id" loading={loading} columns={columns} dataSource={list} scroll={{ x: 1050 }} pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条单据`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      <StockOrderModal open={modalOpen} editingId={editing?.id ?? null} saving={saving} form={form} products={products} warehouses={warehouses} onCancel={() => setModalOpen(false)} onOk={handleSave} />
      <Modal title="单据详情" open={!!detail} onCancel={() => setDetail(null)} footer={null} width={760}>
        {detail && (
          <>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="单号">{detail.no}</Descriptions.Item>
              <Descriptions.Item label="类型">{bizTypeLabel(detail.type)}</Descriptions.Item>
              <Descriptions.Item label="单据日期">{dayjs(detail.orderTime).format('YYYY-MM-DD HH:mm:ss')}</Descriptions.Item>
              <Descriptions.Item label="状态">{detail.status === 20 ? '已审核' : '未审核'}</Descriptions.Item>
              <Descriptions.Item label="其它费用">{formatYuan(detail.otherPrice)}</Descriptions.Item>
              <Descriptions.Item label="总金额">{formatYuan(detail.totalPrice)}</Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{detail.remark || '-'}</Descriptions.Item>
            </Descriptions>
            <Table
              size="small"
              rowKey={(_, idx) => String(idx)}
              pagination={false}
              dataSource={Array.isArray(detail.items) ? detail.items : []}
              columns={[
                { title: '产品', dataIndex: 'productId', render: (id: number) => productMap.get(id) || `#${id}` },
                { title: detail.type === 'STOCK_MOVE' ? '调出仓库' : '仓库', dataIndex: 'warehouseId', render: (id: number) => warehouseMap.get(id) || `#${id}` },
                ...(detail.type === 'STOCK_MOVE' ? [{ title: '调入仓库', dataIndex: 'toWarehouseId', render: (id: number) => warehouseMap.get(id) || `#${id}` }] : []),
                { title: '数量', dataIndex: 'count', width: 80 },
                { title: '单价', dataIndex: 'productPrice', width: 95, render: formatYuan },
                { title: '小计', dataIndex: 'totalPrice', width: 100, render: formatYuan },
                { title: '备注', dataIndex: 'remark', render: (v: string) => v || '-' },
              ]}
            />
          </>
        )}
      </Modal>
    </>
  );
};
