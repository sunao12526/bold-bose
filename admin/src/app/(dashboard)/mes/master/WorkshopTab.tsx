'use client';

import React, { useMemo, useState } from 'react';
import { App, Button, Input, Popconfirm, Space, Switch, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { MesWorkshop, fmtTime } from './types';
import { WorkshopModal } from './WorkshopModal';

interface Props {
  workshops: MesWorkshop[];
  loading: boolean;
  onRefresh: () => void;
}

export const WorkshopTab: React.FC<Props> = ({ workshops, loading, onRefresh }) => {
  const { message } = App.useApp();
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MesWorkshop | null>(null);

  const filteredData = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return workshops;
    return workshops.filter(
      (w) =>
        w.code.toLowerCase().includes(q) ||
        w.name.toLowerCase().includes(q) ||
        (w.chargeBy || '').toLowerCase().includes(q),
    );
  }, [workshops, keyword]);

  const handleToggleStatus = async (record: MesWorkshop, checked: boolean) => {
    const nextStatus = checked ? 'ENABLE' : 'DISABLE';
    try {
      await axiosInstance.put(`/mes/workshop/${record.id}`, { status: nextStatus });
      message.success(checked ? '车间已启用' : '车间已停用');
      onRefresh();
    } catch (err: any) {
      message.error(err?.message || '更新车间状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/mes/workshop/${id}`);
      message.success('车间已删除');
      onRefresh();
    } catch (err: any) {
      message.error(err?.message || '删除车间失败');
    }
  };

  const columns: ColumnsType<MesWorkshop> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '车间编码',
      dataIndex: 'code',
      width: 140,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '车间名称',
      dataIndex: 'name',
      width: 170,
      ellipsis: true,
      render: (v: string) => <b>{v}</b>,
    },
    {
      title: '面积 (㎡)',
      dataIndex: 'area',
      width: 110,
      render: (v?: number | null) => (v !== undefined && v !== null ? v : '-'),
    },
    {
      title: '负责人',
      dataIndex: 'chargeBy',
      width: 110,
      render: (v?: string | null) => v || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string, r) => (
        <Switch
          checked={s === 'ENABLE'}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={(checked) => handleToggleStatus(r, checked)}
        />
      ),
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '创建时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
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
          <Popconfirm title="确认删除该车间？" onConfirm={() => handleDelete(r.id)}>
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
        <Input.Search
          allowClear
          style={{ width: 280 }}
          placeholder="搜索编码 / 名称 / 负责人"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            新增车间
          </Button>
          <Button icon={<ReloadOutlined />} onClick={onRefresh}>
            刷新
          </Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={filteredData}
        scroll={{ x: 1080 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <WorkshopModal
        open={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
        onSuccess={onRefresh}
      />
    </>
  );
};
