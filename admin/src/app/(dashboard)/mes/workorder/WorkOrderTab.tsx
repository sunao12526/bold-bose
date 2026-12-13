'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Input, Popconfirm, Progress, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  MesWorkOrder,
  SimpleItem,
  SimpleWorkshop,
  WORK_ORDER_STATUS_OPTIONS,
  fmtDate,
  fmtTime,
} from './types';
import { WorkOrderModal } from './WorkOrderModal';
import { WorkOrderBomModal } from './WorkOrderBomModal';

interface Props {
  active: boolean;
  refreshTick: number;
  items: SimpleItem[];
  workshops: SimpleWorkshop[];
  onDataChange: () => void;
  onQuickFeedback: (workOrderId: number) => void;
  onViewFeedbacks: (workOrderId: number) => void;
}

export const WorkOrderTab: React.FC<Props> = ({
  active,
  refreshTick,
  items,
  workshops,
  onDataChange,
  onQuickFeedback,
  onViewFeedbacks,
}) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [orders, setOrders] = useState<MesWorkOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [bomOrder, setBomOrder] = useState<MesWorkOrder | null>(null);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const workshopMap = useMemo(() => new Map(workshops.map((w) => [w.id, w.name])), [workshops]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.code?.trim()) params.code = filters.code.trim();
      if (filters.name?.trim()) params.name = filters.name.trim();
      if (filters.status !== undefined && filters.status !== null) params.status = filters.status;
      const res = await axiosInstance.get('/mes/work-order/page', { params });
      setOrders(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载生产工单失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, refreshTick, loadData]);

  const handleConfirm = async (id: number) => {
    try {
      await axiosInstance.put(`/mes/work-order/${id}/confirm`);
      message.success('工单已确认下达投产');
      loadData();
      onDataChange();
    } catch (err: any) {
      message.error(err?.message || '工单下达失败');
    }
  };

  const handleCancel = async (id: number) => {
    try {
      await axiosInstance.put(`/mes/work-order/${id}/cancel`);
      message.success('工单已取消');
      loadData();
      onDataChange();
    } catch (err: any) {
      message.error(err?.message || '取消工单失败');
    }
  };

  const columns: ColumnsType<MesWorkOrder> = [
    { title: '工单编号', dataIndex: 'code', width: 170, render: (v: string) => <Typography.Text code>{v}</Typography.Text> },
    { title: '工单名称', dataIndex: 'name', width: 170, ellipsis: true, render: (v: string) => <b>{v}</b> },
    {
      title: '生产产品',
      dataIndex: 'productItemId',
      width: 160,
      ellipsis: true,
      render: (id: number) => itemMap.get(id)?.name || `产品 #${id}`,
    },
    {
      title: '生产车间',
      dataIndex: 'workshopId',
      width: 130,
      render: (id?: number | null) => (id ? workshopMap.get(id) || `车间 #${id}` : '-'),
    },
    {
      title: '完工进度（合格/计划）',
      key: 'progress',
      width: 190,
      render: (_, r) => {
        const pct = Math.min(100, Math.round((r.qualifiedQuantity / Math.max(1, r.quantity)) * 100));
        return (
          <div>
            <Progress percent={pct} size="small" status={r.status === 40 ? 'exception' : r.status === 30 ? 'success' : 'active'} />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              合格 {r.qualifiedQuantity} / 计划 {r.quantity}（不良 {r.defectQuantity}）
            </Typography.Text>
          </div>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 105,
      render: (s: number) => {
        const meta = WORK_ORDER_STATUS_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    { title: '需求交期', dataIndex: 'requestDate', width: 115, render: fmtDate },
    { title: '创建时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 240,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0} wrap>
          {r.status === 10 && (
            <Popconfirm title="确认下达投产该工单？" onConfirm={() => handleConfirm(r.id)}>
              <Button type="link" size="small">确认下达</Button>
            </Popconfirm>
          )}
          {r.status === 20 && (
            <Button type="link" size="small" onClick={() => onQuickFeedback(r.id)}>登记报工</Button>
          )}
          <Button type="link" size="small" onClick={() => onViewFeedbacks(r.id)}>报工记录</Button>
          <Button type="link" size="small" onClick={() => setBomOrder(r)}>BOM需求</Button>
          {(r.status === 10 || r.status === 20) && (
            <Popconfirm title="确认取消该生产工单？" onConfirm={() => handleCancel(r.id)}>
              <Button type="link" size="small" danger>取消</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="code" label="工单编号"><Input allowClear style={{ width: 145 }} placeholder="WO 编号" /></Form.Item>
          <Form.Item name="name" label="工单名称"><Input allowClear style={{ width: 145 }} placeholder="名称关键字" /></Form.Item>
          <Form.Item name="status" label="状态">
            <Select allowClear style={{ width: 130 }} placeholder="全部状态" options={WORK_ORDER_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>新建工单</Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={orders}
        scroll={{ x: 1420 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <WorkOrderModal open={createOpen} items={items} workshops={workshops} onClose={() => setCreateOpen(false)} onSuccess={() => { loadData(); onDataChange(); }} />
      <WorkOrderBomModal open={Boolean(bomOrder)} workOrder={bomOrder} items={items} onClose={() => setBomOrder(null)} />
    </>
  );
};
