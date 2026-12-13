'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Card, Popconfirm, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckOutlined,
  CloseOutlined,
  PlusOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  formatDateTime,
  getUserDisplay,
  OaSeal,
  OaSealApply,
  SEAL_APPLY_STATUS_MAP,
  SEAL_TYPE_OPTIONS,
  SimpleUser,
} from './types';
import { ApplySealModal, CreateSealModal } from './SealModals';

interface Props {
  active: boolean;
  userMap: Record<number, SimpleUser>;
  onDataChanged: () => void;
}

export const SealTab: React.FC<Props> = ({ active, userMap, onDataChanged }) => {
  const { message } = App.useApp();
  const [seals, setSeals] = useState<OaSeal[]>([]);
  const [applies, setApplies] = useState<OaSealApply[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applySealId, setApplySealId] = useState<number | undefined>(undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, aRes] = await Promise.all([
        axiosInstance.get('/oa/seal/list'),
        axiosInstance.get('/oa/seal/apply/list'),
      ]);
      setSeals(Array.isArray(sRes.data) ? sRes.data : []);
      setApplies(Array.isArray(aRes.data) ? aRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '获取印章与申请数据失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const sealMap = useMemo(() => {
    const map: Record<number, OaSeal> = {};
    seals.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [seals]);

  const handleAudit = async (id: number, approved: boolean) => {
    try {
      await axiosInstance.put(`/oa/seal/apply/${id}/audit`, { approved });
      message.success(approved ? '用印申请已同意' : '用印申请已拒绝');
      loadData();
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '审批失败');
    }
  };

  const sealCols: ColumnsType<OaSeal> = [
    { title: '印章名称', dataIndex: 'name', width: 200 },
    {
      title: '印章类型',
      dataIndex: 'type',
      width: 110,
      render: (t: number) => {
        const meta = SEAL_TYPE_OPTIONS.find((o) => o.value === t) || { label: `类型 ${t}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    { title: '保管人', dataIndex: 'keeper', width: 130, render: (v) => v || '-' },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s) => <Tag color={s === 'ENABLE' ? 'green' : 'default'}>{s === 'ENABLE' ? '启用' : '停用'}</Tag>,
    },
    { title: '登记时间', dataIndex: 'createdAt', width: 160, render: (v) => formatDateTime(v) },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, r) => (
        <Button
          type="link"
          size="small"
          icon={<SafetyCertificateOutlined />}
          disabled={r.status !== 'ENABLE'}
          onClick={() => {
            setApplySealId(r.id);
            setApplyOpen(true);
          }}
        >
          申请用印
        </Button>
      ),
    },
  ];

  const applyCols: ColumnsType<OaSealApply> = [
    { title: '印章名称', dataIndex: 'sealId', width: 160, render: (id: number) => sealMap[id]?.name || `印章 #${id}` },
    { title: '用印文件标题', dataIndex: 'title', width: 220, ellipsis: true },
    { title: '份数', dataIndex: 'count', width: 80, render: (v: number) => `${v} 份` },
    { title: '申请人', dataIndex: 'userId', width: 130, render: (id: number) => getUserDisplay(id, userMap) },
    { title: '用印事由', dataIndex: 'reason', ellipsis: true },
    {
      title: '状态',
      dataIndex: 'status',
      width: 96,
      render: (s: number) => {
        const meta = SEAL_APPLY_STATUS_MAP[s] || { label: `状态 ${s}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    { title: '审批时间', dataIndex: 'auditTime', width: 155, render: (v) => formatDateTime(v) },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, r) =>
        r.status === 10 ? (
          <Space size={4}>
            <Popconfirm title="确认同意该用印申请？" onConfirm={() => handleAudit(r.id, true)}>
              <Button type="link" size="small" icon={<CheckOutlined />}>同意</Button>
            </Popconfirm>
            <Popconfirm title="确认拒绝该用印申请？" onConfirm={() => handleAudit(r.id, false)}>
              <Button type="link" size="small" danger icon={<CloseOutlined />}>拒绝</Button>
            </Popconfirm>
          </Space>
        ) : (
          <span style={{ color: '#bfbfbf' }}>-</span>
        ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        size="small"
        title="印章管理台账"
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>登记印章</Button>
          </Space>
        }
      >
        <Table rowKey="id" size="small" loading={loading} columns={sealCols} dataSource={seals} scroll={{ x: 760 }} pagination={{ pageSize: 5 }} />
      </Card>
      <Card
        size="small"
        title="用印申请与审批记录"
        extra={
          <Button type="primary" icon={<SafetyCertificateOutlined />} onClick={() => { setApplySealId(undefined); setApplyOpen(true); }}>
            提交用印申请
          </Button>
        }
      >
        <Table rowKey="id" size="small" loading={loading} columns={applyCols} dataSource={applies} scroll={{ x: 1060 }} pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条申请` }} />
      </Card>

      <CreateSealModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={() => { loadData(); onDataChanged(); }} />
      <ApplySealModal open={applyOpen} seals={seals} defaultSealId={applySealId} onClose={() => setApplyOpen(false)} onSuccess={() => { loadData(); onDataChanged(); }} />
    </Space>
  );
};
