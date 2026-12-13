'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  PayCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  formatCents,
  formatDateTime,
  getUserDisplay,
  OaReimbursement,
  REIMBURSEMENT_STATUS_MAP,
  REIMBURSEMENT_TYPE_OPTIONS,
  SimpleUser,
} from './types';
import { ReimbursementModal } from './ReimbursementModal';
import { ReimbursementDetailDrawer } from './ReimbursementDetailDrawer';

interface Props {
  active: boolean;
  users: SimpleUser[];
  userMap: Record<number, SimpleUser>;
  onDataChanged: () => void;
}

export const ReimbursementTab: React.FC<Props> = ({ active, users, userMap, onDataChanged }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<OaReimbursement[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterUserId, setFilterUserId] = useState<number | undefined>(undefined);
  const [filterStatus, setFilterStatus] = useState<number | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<OaReimbursement | null>(null);

  const loadList = useCallback(
    async (userId = filterUserId) => {
      setLoading(true);
      try {
        const res = await axiosInstance.get('/oa/reimbursement/list', {
          params: userId !== undefined ? { userId } : undefined,
        });
        setItems(Array.isArray(res.data) ? res.data : []);
      } catch (err: any) {
        message.error(err?.message || '获取报销单列表失败');
      } finally {
        setLoading(false);
      }
    },
    [filterUserId, message],
  );

  useEffect(() => {
    if (active) loadList(filterUserId);
  }, [active, filterUserId, loadList]);

  const filtered = useMemo(() => {
    if (filterStatus === undefined) return items;
    return items.filter((item) => item.status === filterStatus);
  }, [items, filterStatus]);

  const handleAudit = async (id: number, approved: boolean) => {
    try {
      await axiosInstance.put(`/oa/reimbursement/${id}/audit`, { approved });
      message.success(approved ? '报销单审批通过' : '报销单已驳回');
      loadList(filterUserId);
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '审批失败');
    }
  };

  const handlePay = async (id: number) => {
    try {
      await axiosInstance.put(`/oa/reimbursement/${id}/pay`);
      message.success('报销款项已确认打款');
      loadList(filterUserId);
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '确认打款失败');
    }
  };

  const columns: ColumnsType<OaReimbursement> = [
    { title: '报销单号', dataIndex: 'no', width: 170 },
    {
      title: '类型',
      dataIndex: 'type',
      width: 100,
      render: (t: number) => {
        const m = REIMBURSEMENT_TYPE_OPTIONS.find((o) => o.value === t) || { label: `类型 ${t}`, color: 'default' };
        return <Tag color={m.color}>{m.label}</Tag>;
      },
    },
    {
      title: '报销标题',
      dataIndex: 'title',
      ellipsis: true,
      render: (text: string, r) => <a onClick={() => setViewing(r)}>{text}</a>,
    },
    { title: '申请人', dataIndex: 'userId', width: 130, render: (id: number) => getUserDisplay(id, userMap) },
    {
      title: '明细数',
      dataIndex: 'details',
      width: 80,
      render: (d: any) => (Array.isArray(d) ? `${d.length} 项` : '-'),
    },
    {
      title: '报销总额',
      dataIndex: 'totalAmount',
      width: 120,
      align: 'right',
      render: (v: number) => <Typography.Text strong style={{ color: '#cf1322' }}>{formatCents(v)}</Typography.Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 120,
      render: (s: number) => {
        const m = REIMBURSEMENT_STATUS_MAP[s] || { label: `状态 ${s}`, color: 'default' };
        return <Tag color={m.color}>{m.label}</Tag>;
      },
    },
    { title: '提交时间', dataIndex: 'createdAt', width: 155, render: (v) => formatDateTime(v) },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_, r) => (
        <Space size={4} wrap>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setViewing(r)}>明细</Button>
          {r.status === 10 && (
            <>
              <Popconfirm title="确认审批通过该报销单？" onConfirm={() => handleAudit(r.id, true)}>
                <Button type="link" size="small" icon={<CheckOutlined />}>通过</Button>
              </Popconfirm>
              <Popconfirm title="确认驳回该报销单？" onConfirm={() => handleAudit(r.id, false)}>
                <Button type="link" size="small" danger icon={<CloseOutlined />}>驳回</Button>
              </Popconfirm>
            </>
          )}
          {r.status === 20 && (
            <Popconfirm title={`确认已向申请人打款 ${formatCents(r.totalAmount)}？`} onConfirm={() => handlePay(r.id)}>
              <Button type="link" size="small" icon={<PayCircleOutlined />}>确认打款</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="按申请人筛选"
            style={{ width: 200 }}
            value={filterUserId}
            onChange={(v) => setFilterUserId(v)}
            options={users.map((u) => ({ value: u.id, label: u.nickname ? `${u.nickname} (${u.username})` : u.username }))}
          />
          <Select
            allowClear
            placeholder="按审批状态筛选"
            style={{ width: 160 }}
            value={filterStatus}
            onChange={(v) => setFilterStatus(v)}
            options={Object.entries(REIMBURSEMENT_STATUS_MAP).map(([k, v]) => ({ value: Number(k), label: v.label }))}
          />
          <Button icon={<ReloadOutlined />} onClick={() => loadList(filterUserId)}>刷新</Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>提交报销单</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={filtered}
        scroll={{ x: 1180 }}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条报销单` }}
      />

      <ReimbursementModal open={modalOpen} onClose={() => setModalOpen(false)} onSuccess={() => { loadList(filterUserId); onDataChanged(); }} />
      <ReimbursementDetailDrawer record={viewing} userMap={userMap} onClose={() => setViewing(null)} />
    </div>
  );
};
