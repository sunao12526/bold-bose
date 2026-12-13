'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Form, Input, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { ITEM_OR_PROD_OPTIONS, MesItem, fmtTime } from './types';
import { ItemModal } from './ItemModal';

interface Props {
  active: boolean;
  onDataChange?: () => void;
}

export const ItemTab: React.FC<Props> = ({ active, onDataChange }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [items, setItems] = useState<MesItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MesItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.code?.trim()) params.code = filters.code.trim();
      if (filters.name?.trim()) params.name = filters.name.trim();
      if (filters.itemOrProd) params.itemOrProd = filters.itemOrProd;
      const res = await axiosInstance.get('/mes/item/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载物料列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const refreshAll = () => {
    loadData();
    onDataChange?.();
  };

  const handleToggleStatus = async (record: MesItem, checked: boolean) => {
    const nextStatus = checked ? 'ENABLE' : 'DISABLE';
    try {
      // 后端 UpdateMesItemSchema 由 .partial() 派生，unit/itemOrProd/status 均带 .default()，需显式附带防止误覆写
      await axiosInstance.put(`/mes/item/${record.id}`, {
        status: nextStatus,
        unit: record.unit,
        itemOrProd: record.itemOrProd,
      });
      message.success(checked ? '物料已启用' : '物料已停用');
      refreshAll();
    } catch (err: any) {
      message.error(err?.message || '更新物料状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/mes/item/${id}`);
      message.success('物料已删除');
      refreshAll();
    } catch (err: any) {
      message.error(err?.message || '删除物料失败');
    }
  };

  const columns: ColumnsType<MesItem> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '物料编码',
      dataIndex: 'code',
      width: 140,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '物料名称',
      dataIndex: 'name',
      width: 170,
      ellipsis: true,
      render: (v: string) => <b>{v}</b>,
    },
    {
      title: '类型',
      dataIndex: 'itemOrProd',
      width: 100,
      render: (v: string) => {
        const meta = ITEM_OR_PROD_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color || 'default'}>{meta?.label || v}</Tag>;
      },
    },
    { title: '规格型号', dataIndex: 'spec', width: 150, ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '单位', dataIndex: 'unit', width: 80 },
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
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>
            编辑
          </Button>
          <Popconfirm title="确认删除该物料？" onConfirm={() => handleDelete(r.id)}>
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
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="code" label="编码">
            <Input allowClear style={{ width: 140 }} placeholder="物料编码" />
          </Form.Item>
          <Form.Item name="name" label="名称">
            <Input allowClear style={{ width: 150 }} placeholder="物料名称" />
          </Form.Item>
          <Form.Item name="itemOrProd" label="类型">
            <Select
              allowClear
              style={{ width: 130 }}
              placeholder="全部类型"
              options={ITEM_OR_PROD_OPTIONS.map(({ value, label }) => ({ value, label }))}
            />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
            新增物料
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
        scroll={{ x: 1180 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <ItemModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSuccess={refreshAll} />
    </>
  );
};
