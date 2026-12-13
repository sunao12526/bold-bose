'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { MesWorkshop, MesWorkstation, fmtTime } from './types';
import { WorkstationModal } from './WorkstationModal';

interface Props {
  active: boolean;
  workshops: MesWorkshop[];
}

export const WorkstationTab: React.FC<Props> = ({ active, workshops }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<MesWorkstation[]>([]);
  const [loading, setLoading] = useState(false);
  const [workshopId, setWorkshopId] = useState<number | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MesWorkstation | null>(null);

  const workshopMap = useMemo(() => new Map(workshops.map((w) => [w.id, w.name])), [workshops]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (workshopId !== undefined) params.workshopId = workshopId;
      const res = await axiosInstance.get('/mes/workstation/list', { params });
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载工作站列表失败');
    } finally {
      setLoading(false);
    }
  }, [workshopId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const handleToggleStatus = async (record: MesWorkstation, checked: boolean) => {
    const nextStatus = checked ? 'ENABLE' : 'DISABLE';
    try {
      await axiosInstance.put(`/mes/workstation/${record.id}`, { status: nextStatus });
      message.success(checked ? '工作站已启用' : '工作站已停用');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '更新工作站状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/mes/workstation/${id}`);
      message.success('工作站已删除');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '删除工作站失败');
    }
  };

  const columns: ColumnsType<MesWorkstation> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '工作站编码',
      dataIndex: 'code',
      width: 140,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '工作站名称',
      dataIndex: 'name',
      width: 160,
      ellipsis: true,
      render: (v: string) => <b>{v}</b>,
    },
    {
      title: '所属车间',
      dataIndex: 'workshopId',
      width: 160,
      ellipsis: true,
      render: (id: number) => workshopMap.get(id) || `车间 #${id}`,
    },
    {
      title: '绑定工序',
      dataIndex: 'process',
      width: 140,
      render: (v?: string | null) => (v ? <Tag color="geekblue">{v}</Tag> : '-'),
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
          <Popconfirm title="确认删除该工作站？" onConfirm={() => handleDelete(r.id)}>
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
        <Space>
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: 240 }}
            placeholder="按所属车间筛选"
            value={workshopId}
            onChange={(v) => setWorkshopId(v)}
            options={workshops.map((w) => ({ value: w.id, label: `${w.name} (${w.code})` }))}
          />
          <Button onClick={() => setWorkshopId(undefined)}>重置</Button>
        </Space>
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            新增工作站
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
        scroll={{ x: 1120 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <WorkstationModal
        open={modalOpen}
        editing={editing}
        workshops={workshops}
        onClose={() => setModalOpen(false)}
        onSuccess={loadData}
      />
    </>
  );
};
