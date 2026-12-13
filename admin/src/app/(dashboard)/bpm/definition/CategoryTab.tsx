'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BpmCategoryRecord, COMMON_STATUS_OPTIONS } from './types';

interface Props {
  active: boolean;
  onChanged?: () => void;
}

export const CategoryTab: React.FC<Props> = ({ active, onChanged }) => {
  const [searchForm] = Form.useForm();
  const [editForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [items, setItems] = useState<BpmCategoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ name?: string; code?: string; status?: string }>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BpmCategoryRecord | null>(null);

  const fetchList = useCallback(async (p = page, ps = pageSize, f = filters) => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page: p, pageSize: ps };
      if (f.name?.trim()) params.name = f.name.trim();
      if (f.code?.trim()) params.code = f.code.trim();
      if (f.status) params.status = f.status;
      const res = await axiosInstance.get<{ items: BpmCategoryRecord[]; total: number }>(
        '/bpm/category',
        { params },
      );
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载流程分类失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters]);

  useEffect(() => {
    if (active) fetchList(page, pageSize, filters);
  }, [active, fetchList, page, pageSize, filters]);

  const openCreate = () => {
    setEditing(null);
    editForm.resetFields();
    editForm.setFieldsValue({ status: 'ENABLE', sort: 0 });
    setModalOpen(true);
  };

  const openEdit = (record: BpmCategoryRecord) => {
    setEditing(record);
    editForm.resetFields();
    editForm.setFieldsValue({
      name: record.name,
      code: record.code,
      description: record.description || '',
      status: record.status,
      sort: record.sort,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await editForm.validateFields();
      setSubmitting(true);
      const payload = {
        name: values.name.trim(),
        code: values.code.trim(),
        description: values.description?.trim() || null,
        status: values.status || 'ENABLE',
        sort: Number(values.sort ?? 0),
      };
      if (editing) {
        await axiosInstance.put(`/bpm/category/${editing.id}`, payload);
        message.success('更新流程分类成功');
      } else {
        await axiosInstance.post('/bpm/category', payload);
        message.success('创建流程分类成功');
      }
      setModalOpen(false);
      fetchList(page, pageSize, filters);
      onChanged?.();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存流程分类失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/bpm/category/${id}`);
      message.success('删除流程分类成功');
      fetchList(page, pageSize, filters);
      onChanged?.();
    } catch (err: any) {
      message.error(err?.message || '删除流程分类失败');
    }
  };

  const columns: ColumnsType<BpmCategoryRecord> = [
    { title: '编号', dataIndex: 'id', width: 80 },
    { title: '分类名称', dataIndex: 'name', width: 160 },
    { title: '分类编码', dataIndex: 'code', width: 160, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '排序', dataIndex: 'sort', width: 80 },
    {
      title: '状态', dataIndex: 'status', width: 90,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'success' : 'error'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 140, fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除该流程分类？" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={searchForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="name"><Input placeholder="分类名称" allowClear style={{ width: 150 }} /></Form.Item>
          <Form.Item name="code"><Input placeholder="分类编码" allowClear style={{ width: 150 }} /></Form.Item>
          <Form.Item name="status"><Select placeholder="状态" allowClear style={{ width: 110 }} options={COMMON_STATUS_OPTIONS} /></Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button>
              <Button onClick={() => { searchForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize, filters)}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增分类</Button>
        </Space>
      </div>
      <Table<BpmCategoryRecord>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 960 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <Modal forceRender title={editing ? '编辑流程分类' : '新增流程分类'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={handleSubmit} confirmLoading={submitting} width={520}>
        <Form form={editForm} layout="vertical">
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }, { max: 64 }]}><Input placeholder="如：人事行政" /></Form.Item>
          <Form.Item name="code" label="分类编码" rules={[{ required: true, message: '请输入分类编码' }, { max: 64 }]}><Input placeholder="如：oa_hr（唯一标识）" disabled={Boolean(editing)} /></Form.Item>
          <Space style={{ width: '100%' }} size={16}>
            <Form.Item name="sort" label="排序" style={{ width: 220 }}><InputNumber min={0} max={9999} style={{ width: '100%' }} /></Form.Item>
            <Form.Item name="status" label="状态" style={{ width: 220 }} rules={[{ required: true }]}><Select options={COMMON_STATUS_OPTIONS} /></Form.Item>
          </Space>
          <Form.Item name="description" label="分类描述" rules={[{ max: 500 }]}><Input.TextArea rows={3} placeholder="选填：说明该分类涵盖的审批业务" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
