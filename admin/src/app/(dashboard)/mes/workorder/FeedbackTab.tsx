'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  FEEDBACK_STATUS_OPTIONS,
  MesFeedback,
  MesWorkOrder,
  SimpleWorkstation,
  fmtTime,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  selectedWorkOrderId?: number;
  onSelectWorkOrderId: (id?: number) => void;
  workOrders: MesWorkOrder[];
  workstations: SimpleWorkstation[];
  onOpenFeedbackModal: (workOrderId?: number) => void;
  onWorkOrderUpdated: () => void;
}

export const FeedbackTab: React.FC<Props> = ({
  active,
  refreshTick,
  selectedWorkOrderId,
  onSelectWorkOrderId,
  workOrders,
  workstations,
  onOpenFeedbackModal,
  onWorkOrderUpdated,
}) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<MesFeedback[]>([]);
  const [loading, setLoading] = useState(false);

  const woMap = useMemo(() => new Map(workOrders.map((w) => [w.id, w])), [workOrders]);
  const wsMap = useMemo(() => new Map(workstations.map((s) => [s.id, s])), [workstations]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (selectedWorkOrderId !== undefined) params.workOrderId = selectedWorkOrderId;
      const res = await axiosInstance.get('/mes/feedback/list', { params });
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载生产报工记录失败');
    } finally {
      setLoading(false);
    }
  }, [selectedWorkOrderId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, refreshTick, loadData]);

  const handleApprove = async (id: number) => {
    try {
      const res = await axiosInstance.put(`/mes/feedback/${id}/approve`);
      if (res.data?.workOrder?.status === 30) {
        message.success('报工已审批入账，关联工单合格数已达标并自动完工！');
      } else {
        message.success('报工已审批入账，工单进度已更新');
      }
      loadData();
      onWorkOrderUpdated();
    } catch (err: any) {
      message.error(err?.message || '审批报工失败');
    }
  };

  const columns: ColumnsType<MesFeedback> = [
    { title: '报工ID', dataIndex: 'id', width: 80 },
    {
      title: '关联生产工单',
      dataIndex: 'workOrderId',
      width: 220,
      ellipsis: true,
      render: (id: number) => {
        const wo = woMap.get(id);
        return wo ? (
          <span>
            <Typography.Text code>{wo.code}</Typography.Text> {wo.name}
          </span>
        ) : (
          `工单 #${id}`
        );
      },
    },
    {
      title: '工作站',
      dataIndex: 'workstationId',
      width: 150,
      ellipsis: true,
      render: (id?: number | null) => (id ? wsMap.get(id)?.name || `工站 #${id}` : '-'),
    },
    { title: '本次报工总数', dataIndex: 'quantity', width: 115, render: (v: number) => <b>{v}</b> },
    {
      title: '合格数',
      dataIndex: 'qualifiedQty',
      width: 95,
      render: (v: number) => <Typography.Text type="success">{v}</Typography.Text>,
    },
    {
      title: '不良数',
      dataIndex: 'defectQty',
      width: 95,
      render: (v: number) => (v > 0 ? <Typography.Text type="danger">{v}</Typography.Text> : v),
    },
    {
      title: '审批状态',
      dataIndex: 'status',
      width: 115,
      render: (s: number) => {
        const meta = FEEDBACK_STATUS_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    { title: '报工人ID', dataIndex: 'userId', width: 90 },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '报工时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, r) =>
        r.status === 10 ? (
          <Popconfirm
            title="确认审批入账该报工单？审批后将自动累加至工单进度。"
            onConfirm={() => handleApprove(r.id)}
          >
            <Button type="link" size="small" icon={<CheckCircleOutlined />}>
              审批入账
            </Button>
          </Popconfirm>
        ) : (
          <Typography.Text type="secondary">已入账</Typography.Text>
        ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Space>
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: 280 }}
            placeholder="按生产工单筛选"
            value={selectedWorkOrderId}
            onChange={(v) => onSelectWorkOrderId(v)}
            options={workOrders.map((wo) => ({ value: wo.id, label: `${wo.code} · ${wo.name}` }))}
          />
          <Button onClick={() => onSelectWorkOrderId(undefined)}>重置</Button>
        </Space>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => onOpenFeedbackModal(selectedWorkOrderId)}>
            登记报工
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>
            刷新
          </Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1320 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
    </>
  );
};
