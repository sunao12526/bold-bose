'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Drawer, Popconfirm, Radio, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { IotProduct, IotThingModel, THING_MODEL_TYPE_OPTIONS, fmtTime } from './types';
import { ThingModelModal } from './ThingModelModal';

interface Props {
  product: IotProduct | null;
  onClose: () => void;
}

export const ThingModelDrawer: React.FC<Props> = ({ product, onClose }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<IotThingModel[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [typeFilter, setTypeFilter] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IotThingModel | null>(null);

  const loadData = useCallback(async () => {
    if (!product) return;
    setLoading(true);
    try {
      const params: Record<string, any> = { productId: product.id, page, pageSize };
      if (typeFilter) params.type = typeFilter;
      const res = await axiosInstance.get('/iot/thing-model/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载物模型失败');
    } finally {
      setLoading(false);
    }
  }, [product, page, pageSize, typeFilter, message]);

  useEffect(() => {
    if (product) {
      setPage(1);
      setTypeFilter(undefined);
    }
  }, [product]);

  useEffect(() => {
    if (product) loadData();
  }, [product, loadData]);

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/iot/thing-model/${id}`);
      message.success('物模型功能点已删除');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<IotThingModel> = [
    {
      title: '类型',
      dataIndex: 'type',
      width: 80,
      render: (t: number) => {
        const meta = THING_MODEL_TYPE_OPTIONS.find((o) => o.value === t);
        return <Tag color={meta?.color || 'default'}>{meta?.label || t}</Tag>;
      },
    },
    { title: '功能名称', dataIndex: 'name', width: 140 },
    {
      title: '标识符',
      dataIndex: 'identifier',
      width: 140,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    { title: '数据类型', dataIndex: 'dataType', width: 95 },
    {
      title: '规格定义',
      dataIndex: 'property',
      ellipsis: true,
      render: (prop: Record<string, any> | null) => {
        if (!prop || Object.keys(prop).length === 0) return '-';
        return <Typography.Text code style={{ fontSize: 12 }}>{JSON.stringify(prop)}</Typography.Text>;
      },
    },
    { title: '创建时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 140,
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>编辑</Button>
          <Popconfirm title="确认删除该物模型功能点？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Drawer
      title={product ? `物模型定义 - ${product.name} (${product.productKey})` : '物模型定义'}
      open={!!product}
      width={880}
      onClose={onClose}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Radio.Group
          value={typeFilter ?? 0}
          onChange={(e) => { setPage(1); setTypeFilter(e.target.value || undefined); }}
          optionType="button"
          buttonStyle="solid"
          options={[
            { value: 0, label: '全部功能' },
            ...THING_MODEL_TYPE_OPTIONS.map(({ value, label }) => ({ value, label })),
          ]}
        />
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
            新增功能点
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
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      {product && (
        <ThingModelModal
          open={modalOpen}
          productId={product.id}
          editing={editing}
          onClose={() => setModalOpen(false)}
          onSuccess={loadData}
        />
      )}
    </Drawer>
  );
};
