'use client';

import React, { useMemo, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  MACHINERY_STATUS_OPTIONS,
  MesMachinery,
  SimpleWorkshop,
  fmtTime,
} from './types';
import { MachineryModal } from './MachineryModal';

interface Props {
  machineries: MesMachinery[];
  loading: boolean;
  workshops: SimpleWorkshop[];
  onRefresh: () => void;
  onQuickRepair: (machineryId: number) => void;
}

export const MachineryTab: React.FC<Props> = ({
  machineries,
  loading,
  workshops,
  onRefresh,
  onQuickRepair,
}) => {
  const { message } = App.useApp();
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MesMachinery | null>(null);

  const workshopMap = useMemo(() => new Map(workshops.map((w) => [w.id, w.name])), [workshops]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return machineries.filter((m) => {
      if (statusFilter !== undefined && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.code.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        (m.brand || '').toLowerCase().includes(q) ||
        (m.spec || '').toLowerCase().includes(q)
      );
    });
  }, [machineries, keyword, statusFilter]);

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/mes/machinery/${id}`);
      message.success('设备已从台账删除');
      onRefresh();
    } catch (err: any) {
      message.error(err?.message || '删除设备失败');
    }
  };

  const columns: ColumnsType<MesMachinery> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '设备编码',
      dataIndex: 'code',
      width: 140,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '设备名称',
      dataIndex: 'name',
      width: 160,
      ellipsis: true,
      render: (v: string) => <b>{v}</b>,
    },
    { title: '品牌', dataIndex: 'brand', width: 110, render: (v?: string | null) => v || '-' },
    { title: '型号规格', dataIndex: 'spec', width: 130, ellipsis: true, render: (v?: string | null) => v || '-' },
    {
      title: '所属车间',
      dataIndex: 'workshopId',
      width: 140,
      render: (id?: number | null) => (id ? workshopMap.get(id) || `车间 #${id}` : '-'),
    },
    {
      title: '运行状态',
      dataIndex: 'status',
      width: 105,
      render: (s: number) => {
        const meta = MACHINERY_STATUS_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '登记时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 210,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>
            编辑
          </Button>
          {r.status !== 3 && (
            <Button type="link" size="small" icon={<ToolOutlined />} onClick={() => onQuickRepair(r.id)}>
              报修
            </Button>
          )}
          <Popconfirm title="确认删除该生产设备？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Space wrap>
          <Input.Search
            allowClear
            style={{ width: 240 }}
            placeholder="搜索编码 / 名称 / 品牌 / 规格"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Select
            allowClear
            style={{ width: 140 }}
            placeholder="设备状态"
            value={statusFilter}
            onChange={setStatusFilter}
            options={MACHINERY_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
          />
        </Space>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
            新增设备
          </Button>
          <Button icon={<ReloadOutlined />} onClick={onRefresh}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={filtered}
        scroll={{ x: 1320 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <MachineryModal
        open={modalOpen}
        editing={editing}
        workshops={workshops}
        onClose={() => setModalOpen(false)}
        onSuccess={onRefresh}
      />
    </>
  );
};
