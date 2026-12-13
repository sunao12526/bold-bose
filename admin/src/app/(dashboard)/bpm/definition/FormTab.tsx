'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, Descriptions, Drawer, Form, Input, Popconfirm, Select, Space, Table, Tag, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BpmFormRecord, COMMON_STATUS_OPTIONS } from './types';
import { FormEditModal } from './FormEditModal';

interface Props {
  active: boolean;
}

export const FormTab: React.FC<Props> = ({ active }) => {
  const [searchForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BpmFormRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ name?: string; status?: string }>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BpmFormRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<BpmFormRecord | null>(null);

  const fetchList = useCallback(async (p = page, ps = pageSize, f = filters) => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page: p, pageSize: ps };
      if (f.name?.trim()) params.name = f.name.trim();
      if (f.status) params.status = f.status;
      const res = await axiosInstance.get<{ items: BpmFormRecord[]; total: number }>('/bpm/form', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载动态表单失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters]);

  useEffect(() => {
    if (active) fetchList(page, pageSize, filters);
  }, [active, fetchList, page, pageSize, filters]);

  const openDetail = async (id: number) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await axiosInstance.get<BpmFormRecord>(`/bpm/form/${id}`);
      setDetail(res.data);
    } catch (err: any) {
      message.error(err?.message || '获取表单详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const openEdit = async (record: BpmFormRecord) => {
    try {
      const res = await axiosInstance.get<BpmFormRecord>(`/bpm/form/${record.id}`);
      setEditing(res.data || record);
      setModalOpen(true);
    } catch (err: any) {
      message.error(err?.message || '读取表单详情失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/bpm/form/${id}`);
      message.success('删除动态表单成功');
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      message.error(err?.message || '删除动态表单失败');
    }
  };

  const columns: ColumnsType<BpmFormRecord> = [
    { title: '编号', dataIndex: 'id', width: 80 },
    { title: '表单名称', dataIndex: 'name', width: 200 },
    {
      title: '字段数量', dataIndex: 'fields', width: 110,
      render: (fields: any[]) => <Tag color="geekblue">{Array.isArray(fields) ? fields.length : 0} 个字段</Tag>,
    },
    {
      title: '状态', dataIndex: 'status', width: 90,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'success' : 'error'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 200, fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openDetail(record.id)}>详情</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除该动态表单？" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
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
          <Form.Item name="name"><Input placeholder="表单名称" allowClear style={{ width: 180 }} /></Form.Item>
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
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新增表单</Button>
        </Space>
      </div>
      <Table<BpmFormRecord>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 960 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <FormEditModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSuccess={() => fetchList(page, pageSize, filters)} />
      <Drawer title="动态表单详情" open={detailOpen} onClose={() => setDetailOpen(false)} width={640} loading={detailLoading}>
        {detail && (
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="表单编号">{detail.id}</Descriptions.Item>
              <Descriptions.Item label="状态"><Tag color={detail.status === 'ENABLE' ? 'success' : 'error'}>{detail.status === 'ENABLE' ? '启用' : '禁用'}</Tag></Descriptions.Item>
              <Descriptions.Item label="表单名称" span={2}>{detail.name}</Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{detail.remark || '-'}</Descriptions.Item>
            </Descriptions>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>字段定义（fields）</div>
              <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, maxHeight: 260, overflow: 'auto', fontSize: 12 }}>
                {JSON.stringify(detail.fields, null, 2)}
              </pre>
            </div>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>表单配置（conf）</div>
              <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, maxHeight: 200, overflow: 'auto', fontSize: 12 }}>
                {JSON.stringify(detail.conf, null, 2)}
              </pre>
            </div>
          </Space>
        )}
      </Drawer>
    </div>
  );
};
