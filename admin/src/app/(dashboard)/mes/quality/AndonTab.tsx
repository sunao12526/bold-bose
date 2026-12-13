'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AlertOutlined, CheckOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  ANDON_LEVEL_OPTIONS,
  ANDON_STATUS_OPTIONS,
  MesAndonRecord,
  SimpleWorkOrder,
  SimpleWorkstation,
  fmtTime,
} from './types';
import { AndonCreateModal } from './AndonCreateModal';
import { AndonHandleModal } from './AndonHandleModal';

interface Props {
  active: boolean;
  workstations: SimpleWorkstation[];
  workOrders: SimpleWorkOrder[];
  onStatsChange: () => void;
}

export const AndonTab: React.FC<Props> = ({ active, workstations, workOrders, onStatsChange }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<MesAndonRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [handlingRecord, setHandlingRecord] = useState<MesAndonRecord | null>(null);

  const wsMap = useMemo(() => new Map(workstations.map((s) => [s.id, s])), [workstations]);
  const woMap = useMemo(() => new Map(workOrders.map((w) => [w.id, w])), [workOrders]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (statusFilter !== undefined && statusFilter !== null) {
        params.status = statusFilter;
      }
      const res = await axiosInstance.get('/mes/andon/list', { params });
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载安灯呼叫记录失败');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const columns: ColumnsType<MesAndonRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '异常工作站',
      dataIndex: 'workstationId',
      width: 160,
      ellipsis: true,
      render: (id: number) => <b>{wsMap.get(id)?.name || `工站 #${id}`}</b>,
    },
    {
      title: '关联工单',
      dataIndex: 'workOrderId',
      width: 165,
      render: (id?: number | null) =>
        id ? <Typography.Text code>{woMap.get(id)?.code || `#${id}`}</Typography.Text> : '-',
    },
    {
      title: '告警级别',
      dataIndex: 'level',
      width: 90,
      render: (lvl: number) => {
        const meta = ANDON_LEVEL_OPTIONS.find((o) => o.value === lvl);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? lvl}</Tag>;
      },
    },
    { title: '异常呼叫原因', dataIndex: 'reason', width: 220, ellipsis: true },
    {
      title: '处置状态',
      dataIndex: 'status',
      width: 95,
      render: (s: number) => {
        const meta = ANDON_STATUS_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    {
      title: '处理结果说明',
      dataIndex: 'handleRemark',
      width: 200,
      ellipsis: true,
      render: (v?: string | null) => v || '-',
    },
    { title: '呼叫时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    { title: '闭环时间', dataIndex: 'handleTime', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 115,
      fixed: 'right',
      render: (_, r) =>
        r.status === 0 ? (
          <Button
            type="link"
            size="small"
            icon={<CheckOutlined />}
            onClick={() => setHandlingRecord(r)}
          >
            响应处理
          </Button>
        ) : (
          <Typography.Text type="secondary">已闭环</Typography.Text>
        ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Space>
          <Select
            allowClear
            style={{ width: 160 }}
            placeholder="按处置状态筛选"
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            options={ANDON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
          />
          <Button onClick={() => setStatusFilter(undefined)}>重置</Button>
        </Space>
        <Space>
          <Button type="primary" danger icon={<AlertOutlined />} onClick={() => setCreateOpen(true)}>
            发起安灯呼叫
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1450 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <AndonCreateModal
        open={createOpen}
        workstations={workstations}
        workOrders={workOrders}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {
          loadData();
          onStatsChange();
        }}
      />
      <AndonHandleModal
        open={Boolean(handlingRecord)}
        record={handlingRecord}
        workstationName={handlingRecord ? wsMap.get(handlingRecord.workstationId)?.name : undefined}
        onClose={() => setHandlingRecord(null)}
        onSuccess={() => {
          loadData();
          onStatsChange();
        }}
      />
    </>
  );
};
