'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, errMsg, type PageResult } from '../../purchase/components/shared';

interface AccountRecord {
  id: number;
  name: string;
  no?: string | null;
  remark?: string | null;
  status: 'ENABLE' | 'DISABLE';
  sort: number;
  defaultStatus: boolean;
  createdAt: string;
}

/** 结算账户管理（/erp/account/page、POST、PUT/:id、DELETE/:id） */
export default function AccountTab() {
  const [form] = Form.useForm();
  const [filters, setFilters] = useState<{ name?: string; status?: string }>({});
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<AccountRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<AccountRecord | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<PageResult<AccountRecord>>('/erp/account/page', {
        params: { page, pageSize, ...query },
      });
      setData(res.data?.items ?? []);
      setTotal(res.data?.total ?? 0);
    } catch (e) {
      message.error(errMsg(e, '加载结算账户失败'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, query]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openModal = (record?: AccountRecord) => {
    setEditing(record ?? null);
    form.resetFields();
    form.setFieldsValue(record ? { ...record } : { status: 'ENABLE', sort: 0, defaultStatus: false });
    setOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editing) await axiosInstance.put(`/erp/account/${editing.id}`, values);
      else await axiosInstance.post('/erp/account', values);
      message.success('保存成功');
      setOpen(false);
      fetchData();
    } catch (e) {
      message.error(errMsg(e, '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/erp/account/${id}`);
      message.success('删除成功');
      if (data.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
    } catch (e) {
      message.error(errMsg(e, '删除失败'));
    }
  };

  const columns: ColumnsType<AccountRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '账户名称', dataIndex: 'name' },
    { title: '账户编号', dataIndex: 'no', render: (v) => v || '-' },
    { title: '排序', dataIndex: 'sort', width: 70 },
    { title: '默认', dataIndex: 'defaultStatus', width: 80, render: (v) => (v ? <Tag color="blue">默认</Tag> : '-') },
    {
      title: '状态', dataIndex: 'status', width: 80,
      render: (v) => <Tag color={v === 'ENABLE' ? 'green' : 'default'}>{v === 'ENABLE' ? '启用' : '停用'}</Tag>,
    },
    { title: '备注', dataIndex: 'remark', render: (v) => v || '-' },
    {
      title: '操作', width: 140,
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该结算账户？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const doSearch = () => { setPage(1); setQuery(filters); };

  return (
    <Card variant="borderless" styles={{ body: { padding: 0 } }}>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="账户名称" style={{ width: 160 }} onPressEnter={doSearch}
          onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value || undefined }))} />
        <Select allowClear placeholder="状态" style={{ width: 100 }} options={COMMON_STATUS_OPTIONS}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))} />
        <Button type="primary" onClick={doSearch}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增账户</Button>
      </Space>
      <Table
        rowKey="id" size="middle" loading={loading} columns={columns} dataSource={data}
        pagination={{
          current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <Modal
        title={editing ? '编辑结算账户' : '新增结算账户'} open={open} forceRender
        confirmLoading={saving} onOk={handleSubmit} onCancel={() => setOpen(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="账户名称" rules={[{ required: true, message: '请输入账户名称' }]}><Input maxLength={100} /></Form.Item>
          <Form.Item name="no" label="账户编号"><Input maxLength={64} /></Form.Item>
          <Form.Item name="sort" label="排序"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="status" label="状态"><Select options={COMMON_STATUS_OPTIONS} /></Form.Item>
          <Form.Item name="defaultStatus" label="设为默认账户" valuePropName="checked"><Switch /></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
