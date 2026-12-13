'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Input, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ApartmentOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  DEVICE_TYPE_OPTIONS,
  IotProduct,
  IotProductCategory,
  NET_TYPE_OPTIONS,
  PRODUCT_STATUS_OPTIONS,
  fmtTime,
  labelOf,
} from './types';
import { ProductModal } from './ProductModal';
import { ThingModelDrawer } from './ThingModelDrawer';

interface Props {
  active: boolean;
  categories: IotProductCategory[];
}

export const ProductTab: React.FC<Props> = ({ active, categories }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [items, setItems] = useState<IotProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IotProduct | null>(null);
  const [tmProduct, setTmProduct] = useState<IotProduct | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.name?.trim()) params.name = filters.name.trim();
      if (filters.productKey?.trim()) params.productKey = filters.productKey.trim();
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.status !== undefined && filters.status !== null) params.status = filters.status;
      const res = await axiosInstance.get('/iot/product/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载产品列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const handleToggleStatus = async (record: IotProduct) => {
    const nextStatus = record.status === 1 ? 0 : 1;
    try {
      await axiosInstance.put(`/iot/product/${record.id}/status`, { status: nextStatus });
      message.success(nextStatus === 1 ? '产品已发布' : '产品已撤销发布');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '切换产品状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/iot/product/${id}`);
      message.success('产品已删除');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '删除产品失败');
    }
  };

  const columns: ColumnsType<IotProduct> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '产品名称', dataIndex: 'name', width: 170, ellipsis: true, render: (v: string) => <b>{v}</b> },
    {
      title: 'ProductKey',
      dataIndex: 'productKey',
      width: 170,
      render: (v: string) => <Typography.Text code copyable>{v}</Typography.Text>,
    },
    {
      title: '所属分类',
      dataIndex: 'categoryId',
      width: 130,
      render: (cid: number) => categoryMap.get(cid) || `分类 #${cid}`,
    },
    { title: '节点类型', dataIndex: 'deviceType', width: 105, render: (v: number) => labelOf(DEVICE_TYPE_OPTIONS, v) },
    { title: '联网方式', dataIndex: 'netType', width: 95, render: (v: number) => labelOf(NET_TYPE_OPTIONS, v) },
    { title: '接入协议', dataIndex: 'protocolType', width: 90, render: (v: string) => <Tag>{v}</Tag> },
    {
      title: '发布状态',
      dataIndex: 'status',
      width: 95,
      render: (s: number) => {
        const meta = PRODUCT_STATUS_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    { title: '创建时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 280,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<ApartmentOutlined />} onClick={() => setTmProduct(r)}>物模型</Button>
          <Popconfirm
            title={r.status === 1 ? '确认撤销发布该产品？' : '确认发布该产品？'}
            onConfirm={() => handleToggleStatus(r)}
          >
            <Button type="link" size="small" icon={r.status === 1 ? <StopOutlined /> : <CheckCircleOutlined />}>
              {r.status === 1 ? '撤销' : '发布'}
            </Button>
          </Popconfirm>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>编辑</Button>
          <Popconfirm title="确认删除该产品？" description="存在已绑定设备时将无法删除" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" style={{ rowGap: 8 }} onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="name" label="产品名称"><Input allowClear placeholder="名称关键字" style={{ width: 150 }} /></Form.Item>
          <Form.Item name="productKey" label="ProductKey"><Input allowClear placeholder="精确 Key" style={{ width: 150 }} /></Form.Item>
          <Form.Item name="categoryId" label="产品分类">
            <Select allowClear style={{ width: 150 }} placeholder="全部分类" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select allowClear style={{ width: 110 }} placeholder="全部" options={PRODUCT_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新增产品</Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1320 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <ProductModal open={modalOpen} editing={editing} categories={categories} onClose={() => setModalOpen(false)} onSuccess={loadData} />
      <ThingModelDrawer product={tmProduct} onClose={() => setTmProduct(null)} />
    </>
  );
};
