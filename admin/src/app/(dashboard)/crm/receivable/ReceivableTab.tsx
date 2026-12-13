'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckOutlined, CloseOutlined, DeleteOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { RemoteSelect } from '../contract/RemoteSelect';
import { AUDIT_META, AUDIT_OPTIONS, ReceivableRecord, formatMoney, returnTypeText } from './types';

interface Props {
  active: boolean;
  onCreate: () => void;
  refreshSignal: number;
  /** 审批通过会回写回款计划，通知外部刷新计划列表 */
  onChanged: () => void;
  customerMap: Record<number, string>;
  contractMap: Record<number, string>;
}

export const ReceivableTab: React.FC<Props> = ({ active, onCreate, refreshSignal, onChanged, customerMap, contractMap }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<ReceivableRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [no, setNo] = useState('');
  const [customerId, setCustomerId] = useState<number | undefined>();
  const [contractId, setContractId] = useState<number | undefined>();
  const [auditStatus, setAuditStatus] = useState<number | undefined>();

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (no.trim()) params.no = no.trim();
      if (customerId) params.customerId = customerId;
      if (contractId) params.contractId = contractId;
      if (auditStatus !== undefined) params.auditStatus = auditStatus;
      const res = await axiosInstance.get<{ items: ReceivableRecord[]; total: number }>('/crm/receivable/page', { params });
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载回款记录失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, no, customerId, contractId, auditStatus, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList, refreshSignal]);

  const audit = async (row: ReceivableRecord, approved: boolean) => {
    try {
      await axiosInstance.put(`/crm/receivable/${row.id}/audit`, { approved });
      message.success(approved ? '审批通过，已回写回款计划' : '已驳回回款');
      fetchList();
      onChanged();
    } catch (err: any) {
      message.error(err?.message || '审批失败');
    }
  };

  const remove = async (row: ReceivableRecord) => {
    try {
      await axiosInstance.delete(`/crm/receivable/${row.id}`);
      message.success('回款记录已删除');
      if (items.length === 1 && page > 1) setPage(page - 1);
      else fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<ReceivableRecord> = [
    { title: '回款编号', dataIndex: 'no', width: 170 },
    {
      title: '客户',
      dataIndex: 'customerId',
      width: 140,
      ellipsis: true,
      render: (v: number) => customerMap[v] ?? `客户 #${v}`,
    },
    {
      title: '合同',
      dataIndex: 'contractId',
      width: 150,
      ellipsis: true,
      render: (v: number) => contractMap[v] ?? `合同 #${v}`,
    },
    { title: '回款计划', dataIndex: 'planId', width: 100, render: (v) => (v ? `#${v}` : '-') },
    { title: '回款日期', dataIndex: 'returnTime', width: 120, render: (v: string) => dayjs(v).format('YYYY-MM-DD') },
    { title: '回款方式', dataIndex: 'returnType', width: 100, render: returnTypeText },
    {
      title: '回款金额',
      dataIndex: 'price',
      width: 130,
      align: 'right',
      render: (v: number) => <b style={{ color: '#389e0d' }}>{formatMoney(v)}</b>,
    },
    {
      title: '审批状态',
      dataIndex: 'auditStatus',
      width: 100,
      render: (v: number) => {
        const m = AUDIT_META[v] ?? { text: String(v), color: 'default' };
        return <Tag color={m.color}>{m.text}</Tag>;
      },
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    {
      title: '操作',
      fixed: 'right',
      width: 200,
      render: (_, r) => (
        <Space size={0}>
          {r.auditStatus !== 20 && (
            <Popconfirm title="确认审批通过该回款？" onConfirm={() => audit(r, true)}>
              <Button type="link" size="small" icon={<CheckOutlined />}>通过</Button>
            </Popconfirm>
          )}
          {r.auditStatus !== 20 && r.auditStatus !== 30 && (
            <Popconfirm title="确认驳回该回款？" onConfirm={() => audit(r, false)}>
              <Button type="link" size="small" danger icon={<CloseOutlined />}>驳回</Button>
            </Popconfirm>
          )}
          <Popconfirm title="确认删除该回款记录？" onConfirm={() => remove(r)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="回款编号" value={no} style={{ width: 160 }} onChange={(e) => { setNo(e.target.value); setPage(1); }} />
        <RemoteSelect url="/crm/customer/page" placeholder="按客户筛选" value={customerId} style={{ width: 180 }}
          onChange={(v) => { setCustomerId(v ?? undefined); setContractId(undefined); setPage(1); }} />
        <RemoteSelect url="/crm/contract/page" extraParams={customerId ? { customerId } : undefined} placeholder="按合同筛选"
          value={contractId} style={{ width: 180 }} onChange={(v) => { setContractId(v ?? undefined); setPage(1); }} />
        <Select allowClear placeholder="审批状态" options={AUDIT_OPTIONS} value={auditStatus} style={{ width: 120 }}
          onChange={(v) => { setAuditStatus(v); setPage(1); }} />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={onCreate}>新建回款</Button>
      </Space>
      <Table<ReceivableRecord>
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
    </>
  );
};
