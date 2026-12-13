'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  MesQcRecord,
  QC_TYPE_OPTIONS,
  SimpleItem,
  SimpleWorkOrder,
  fmtTime,
} from './types';
import { QcModal } from './QcModal';

interface Props {
  active: boolean;
  items: SimpleItem[];
  workOrders: SimpleWorkOrder[];
  onStatsChange: () => void;
}

export const QcTab: React.FC<Props> = ({ active, items, workOrders, onStatsChange }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [records, setRecords] = useState<MesQcRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const woMap = useMemo(() => new Map(workOrders.map((w) => [w.id, w])), [workOrders]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.qcType) params.qcType = filters.qcType;
      if (filters.workOrderId) params.workOrderId = filters.workOrderId;
      const res = await axiosInstance.get('/mes/qc/page', { params });
      setRecords(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载质量检验单失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const columns: ColumnsType<MesQcRecord> = [
    {
      title: '质检单号',
      dataIndex: 'code',
      width: 170,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '检验类型',
      dataIndex: 'qcType',
      width: 120,
      render: (v: string) => {
        const meta = QC_TYPE_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color || 'default'}>{meta?.label || v}</Tag>;
      },
    },
    {
      title: '受检物料 / 产品',
      dataIndex: 'itemId',
      width: 170,
      ellipsis: true,
      render: (id: number) => <b>{itemMap.get(id)?.name || `物料 #${id}`}</b>,
    },
    {
      title: '关联工单',
      dataIndex: 'workOrderId',
      width: 165,
      ellipsis: true,
      render: (id?: number | null) => (id ? woMap.get(id)?.code || `工单 #${id}` : '-'),
    },
    { title: '检验总数', dataIndex: 'checkQty', width: 95 },
    {
      title: '合格数',
      dataIndex: 'qualifiedQty',
      width: 85,
      render: (v: number) => <Typography.Text type="success">{v}</Typography.Text>,
    },
    {
      title: '不合格数',
      dataIndex: 'defectQty',
      width: 90,
      render: (v: number) => (v > 0 ? <Typography.Text type="danger">{v}</Typography.Text> : v),
    },
    {
      title: '良率',
      dataIndex: 'passRate',
      width: 90,
      render: (v: number) => `${(Number(v || 0) * 100).toFixed(2)}%`,
    },
    {
      title: '判定结论',
      dataIndex: 'result',
      width: 95,
      render: (v: number) => (
        <Tag color={v === 1 ? 'success' : 'error'}>{v === 1 ? '合格' : '不合格'}</Tag>
      ),
    },
    { title: '检验员ID', dataIndex: 'inspectorId', width: 90 },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '检验时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="qcType" label="检验类型">
            <Select
              allowClear
              style={{ width: 150 }}
              placeholder="全部类型"
              options={QC_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))}
            />
          </Form.Item>
          <Form.Item name="workOrderId" label="关联工单">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 220 }}
              placeholder="全部工单"
              options={workOrders.map((wo) => ({ value: wo.id, label: `${wo.code} · ${wo.name}` }))}
            />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
            录入质检单
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={records}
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
      <QcModal
        open={modalOpen}
        items={items}
        workOrders={workOrders}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          loadData();
          onStatsChange();
        }}
      />
    </>
  );
};
