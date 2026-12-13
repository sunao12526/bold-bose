'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Card, Input, Popconfirm, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FileProtectOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { RemoteSelect } from './RemoteSelect';
import { ContractModal } from './ContractModal';
import { ContractDetailDrawer } from './ContractDetailDrawer';
import { AUDIT_META, AUDIT_OPTIONS, ContractRecord, formatMoney } from './types';

const fmtDate = (v?: string | null) => (v ? dayjs(v).format('YYYY-MM-DD') : '-');

export default function CrmContractPage() {
  const { message } = App.useApp();
  const [items, setItems] = useState<ContractRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [name, setName] = useState('');
  const [no, setNo] = useState('');
  const [customerId, setCustomerId] = useState<number | undefined>();
  const [auditStatus, setAuditStatus] = useState<number | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContractRecord | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [customerMap, setCustomerMap] = useState<Record<number, string>>({});
  const [businessMap, setBusinessMap] = useState<Record<number, string>>({});

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (name.trim()) params.name = name.trim();
      if (no.trim()) params.no = no.trim();
      if (customerId) params.customerId = customerId;
      if (auditStatus !== undefined) params.auditStatus = auditStatus;
      const res = await axiosInstance.get<{ items: ContractRecord[]; total: number }>('/crm/contract/page', { params });
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载合同列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, name, no, customerId, auditStatus, message]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // 拉取客户与商机名称映射（仅首次挂载时拉取）
  useEffect(() => {
    Promise.allSettled([
      axiosInstance.get<{ items: { id: number; name: string }[] }>('/crm/customer/page', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get<{ items: { id: number; name: string }[] }>('/crm/business/page', { params: { page: 1, pageSize: 100 } }),
    ]).then(([cusRes, bizRes]) => {
      if (cusRes.status === 'fulfilled') {
        const map: Record<number, string> = {};
        (cusRes.value.data?.items ?? []).forEach((c) => (map[c.id] = c.name));
        setCustomerMap(map);
      }
      if (bizRes.status === 'fulfilled') {
        const map: Record<number, string> = {};
        (bizRes.value.data?.items ?? []).forEach((b) => (map[b.id] = b.name));
        setBusinessMap(map);
      }
    });
  }, []);

  const audit = async (row: ContractRecord, approved: boolean) => {
    try {
      await axiosInstance.put(`/crm/contract/${row.id}/audit`, { approved });
      message.success(approved ? '审批通过，客户已标记为已成交' : '已驳回合同');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '审批失败');
    }
  };

  const remove = async (row: ContractRecord) => {
    try {
      await axiosInstance.delete(`/crm/contract/${row.id}`);
      message.success('合同已删除');
      if (items.length === 1 && page > 1) setPage(page - 1);
      else fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<ContractRecord> = [
    { title: '合同编号', dataIndex: 'no', width: 170 },
    { title: '合同名称', dataIndex: 'name', ellipsis: true },
    {
      title: '客户',
      dataIndex: 'customerId',
      width: 150,
      render: (v: number) => customerMap[v] ?? `客户 #${v}`,
    },
    {
      title: '商机',
      dataIndex: 'businessId',
      width: 140,
      ellipsis: true,
      render: (v: number | null) => (v ? (businessMap[v] ?? `商机 #${v}`) : '-'),
    },
    { title: '下单日期', dataIndex: 'orderDate', width: 110, render: fmtDate },
    {
      title: '合同期限',
      width: 200,
      render: (_, r) => `${fmtDate(r.startTime)} ~ ${fmtDate(r.endTime)}`,
    },
    { title: '产品总额', dataIndex: 'totalProductPrice', width: 120, align: 'right', render: formatMoney },
    { title: '折扣', dataIndex: 'discountPercent', width: 70, render: (v: number) => `${v}%` },
    {
      title: '合同金额',
      dataIndex: 'totalPrice',
      width: 130,
      align: 'right',
      render: (v: number) => <b style={{ color: '#cf1322' }}>{formatMoney(v)}</b>,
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
    {
      title: '操作',
      fixed: 'right',
      width: 310,
      render: (_, r) => {
        const locked = r.auditStatus === 20;
        return (
          <Space size={0} wrap>
            <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setDetailId(r.id)}>
              详情
            </Button>
            {r.auditStatus !== 20 && (
              <Popconfirm title="确认审批通过该合同？" description="通过后将自动标记客户为已成交" onConfirm={() => audit(r, true)}>
                <Button type="link" size="small" icon={<CheckOutlined />}>通过</Button>
              </Popconfirm>
            )}
            {r.auditStatus !== 20 && r.auditStatus !== 30 && (
              <Popconfirm title="确认驳回该合同？" onConfirm={() => audit(r, false)}>
                <Button type="link" size="small" danger icon={<CloseOutlined />}>驳回</Button>
              </Popconfirm>
            )}
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              disabled={locked}
              onClick={() => {
                setEditing(r);
                setModalOpen(true);
              }}
            >
              编辑
            </Button>
            <Popconfirm title="确认删除该合同？" disabled={locked} onConfirm={() => remove(r)}>
              <Button type="link" size="small" danger icon={<DeleteOutlined />} disabled={locked}>删除</Button>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <h2 style={{ margin: '0 0 16px', fontSize: 20, fontWeight: 600 }}>
        <FileProtectOutlined style={{ marginRight: 8, color: '#1677ff' }} />
        合同管理
      </h2>
      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input allowClear placeholder="合同名称" value={name} onChange={(e) => { setName(e.target.value); setPage(1); }} style={{ width: 160 }} />
          <Input allowClear placeholder="合同编号" value={no} onChange={(e) => { setNo(e.target.value); setPage(1); }} style={{ width: 160 }} />
          <RemoteSelect
            url="/crm/customer/page"
            placeholder="按客户筛选"
            value={customerId}
            onChange={(v) => { setCustomerId(v ?? undefined); setPage(1); }}
            style={{ width: 200 }}
          />
          <Select
            allowClear
            placeholder="审批状态"
            options={AUDIT_OPTIONS}
            value={auditStatus}
            onChange={(v) => { setAuditStatus(v); setPage(1); }}
            style={{ width: 130 }}
          />
          <Button icon={<SearchOutlined />} type="primary" onClick={fetchList}>查询</Button>
          <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            新建合同
          </Button>
        </Space>
        <Table<ContractRecord>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={items}
          scroll={{ x: 1500 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
        />
      </Card>
      <ContractModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSaved={fetchList} />
      <ContractDetailDrawer
        contractId={detailId}
        customerMap={customerMap}
        businessMap={businessMap}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}
