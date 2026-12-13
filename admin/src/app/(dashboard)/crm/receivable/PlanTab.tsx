'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Popconfirm, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AccountBookOutlined, DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { RemoteSelect } from '../contract/RemoteSelect';
import { PlanModal } from './PlanModal';
import { PlanRecord, formatMoney, returnTypeText } from './types';

interface Props {
  active: boolean;
  /** 触发「登记回款」（预填该计划） */
  onRegister: (plan: PlanRecord) => void;
  refreshSignal: number;
  customerMap: Record<number, string>;
  contractMap: Record<number, string>;
}

export const PlanTab: React.FC<Props> = ({ active, onRegister, refreshSignal, customerMap, contractMap }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<PlanRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [customerId, setCustomerId] = useState<number | undefined>();
  const [contractId, setContractId] = useState<number | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlanRecord | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (customerId) params.customerId = customerId;
      if (contractId) params.contractId = contractId;
      const res = await axiosInstance.get<{ items: PlanRecord[]; total: number }>('/crm/receivable-plan/page', { params });
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载回款计划失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, customerId, contractId, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList, refreshSignal]);

  const remove = async (row: PlanRecord) => {
    try {
      await axiosInstance.delete(`/crm/receivable-plan/${row.id}`);
      message.success('回款计划已删除');
      if (items.length === 1 && page > 1) setPage(page - 1);
      else fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<PlanRecord> = [
    { title: '期数', dataIndex: 'period', width: 70 },
    {
      title: '客户',
      dataIndex: 'customerId',
      width: 150,
      ellipsis: true,
      render: (v: number) => customerMap[v] ?? `客户 #${v}`,
    },
    {
      title: '合同',
      dataIndex: 'contractId',
      width: 160,
      ellipsis: true,
      render: (v: number) => contractMap[v] ?? `合同 #${v}`,
    },
    { title: '计划金额', dataIndex: 'price', width: 130, align: 'right', render: formatMoney },
    { title: '计划回款日', dataIndex: 'returnTime', width: 120, render: (v: string) => dayjs(v).format('YYYY-MM-DD') },
    { title: '回款方式', dataIndex: 'returnType', width: 100, render: returnTypeText },
    { title: '提前提醒', dataIndex: 'remindDays', width: 90, render: (v: number) => (v > 0 ? `${v} 天` : '-') },
    {
      title: '回款状态',
      dataIndex: 'receivableId',
      width: 100,
      render: (v: number | null) => (v ? <Tag color="success">已回款</Tag> : <Tag>未回款</Tag>),
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    {
      title: '操作',
      fixed: 'right',
      width: 240,
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<AccountBookOutlined />} disabled={!!r.receivableId} onClick={() => onRegister(r)}>
            登记回款
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditing(r);
              setModalOpen(true);
            }}
          >
            编辑
          </Button>
          <Popconfirm title="确认删除该回款计划？" onConfirm={() => remove(r)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <RemoteSelect url="/crm/customer/page" placeholder="按客户筛选" value={customerId} style={{ width: 200 }}
          onChange={(v) => { setCustomerId(v ?? undefined); setContractId(undefined); setPage(1); }} />
        <RemoteSelect url="/crm/contract/page" extraParams={customerId ? { customerId } : undefined} placeholder="按合同筛选"
          value={contractId} style={{ width: 200 }} onChange={(v) => { setContractId(v ?? undefined); setPage(1); }} />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
          新建回款计划
        </Button>
      </Space>
      <Table<PlanRecord>
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1200 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, s) => { setPage(p); setPageSize(s); },
        }}
      />
      <PlanModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSaved={fetchList} />
    </>
  );
};
