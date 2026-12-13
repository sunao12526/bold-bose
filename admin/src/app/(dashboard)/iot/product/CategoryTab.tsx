'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, IotProductCategory, fmtTime } from './types';

interface Props {
  active: boolean;
  onChanged: () => void;
}

export const CategoryTab: React.FC<Props> = ({ active, onChanged }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [form] = Form.useForm();
  const [items, setItems] = useState<IotProductCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<IotProductCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.name?.trim()) params.name = filters.name.trim();
      if (filters.status) params.status = filters.status;
      const res = await axiosInstance.get('/iot/product-category/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载产品分类失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const openModal = (record?: IotProductCategory) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? { name: record.name, sort: record.sort, status: record.status, description: record.description ?? '' }
        : { sort: 0, status: 'ENABLE', description: '' },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name.trim(),
        sort: values.sort ?? 0,
        status: values.status || 'ENABLE',
        description: values.description?.trim() ? values.description.trim() : null,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/iot/product-category/${editing.id}`, payload);
      else await axiosInstance.post('/iot/product-category', payload);
      message.success(editing ? '产品分类已更新' : '产品分类已创建');
      setOpen(false);
      loadData();
      onChanged();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存产品分类失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/iot/product-category/${id}`);
      message.success('产品分类已删除');
      loadData();
      onChanged();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<IotProductCategory> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '分类名称', dataIndex: 'name', width: 200 },
    { title: '排序', dataIndex: 'sort', width: 90 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, render: (v: string) => v || '-' },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该产品分类？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="name" label="分类名称"><Input allowClear placeholder="请输入名称" /></Form.Item>
          <Form.Item name="status" label="状态">
            <Select allowClear style={{ width: 110 }} placeholder="全部" options={COMMON_STATUS_OPTIONS} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增分类</Button>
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
      <Modal
        forceRender
        title={editing ? '编辑产品分类' : '新增产品分类'}
        open={open}
        confirmLoading={saving}
        onCancel={() => setOpen(false)}
        onOk={handleOk}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }, { max: 100, message: '最多 100 个字符' }]}>
            <Input placeholder="例如：温湿度传感器" />
          </Form.Item>
          <Form.Item name="sort" label="排序号">
            <InputNumber precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={COMMON_STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item name="description" label="分类描述" rules={[{ max: 500, message: '最多 500 个字符' }]}>
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="可选填写分类说明" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
