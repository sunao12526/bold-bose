'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, Descriptions, Drawer, Form, Input, Popconfirm, Select, Space, Steps, Table, Tag, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CloudUploadOutlined, DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  APPROVE_TYPE_LABELS, ASSIGNEE_TYPE_LABELS, BpmCategorySimple, BpmFormRecord, BpmModelRecord,
  COMMON_STATUS_OPTIONS, NODE_TYPE_LABELS, SimpleRoleOption, SimpleUserOption,
} from './types';
import { ModelEditModal } from './ModelEditModal';

interface Props {
  active: boolean;
  categoryVersion: number;
}

export const ModelTab: React.FC<Props> = ({ active, categoryVersion }) => {
  const [searchForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BpmModelRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ key?: string; name?: string; categoryCode?: string; status?: string }>({});
  const [categories, setCategories] = useState<BpmCategorySimple[]>([]);
  const [forms, setForms] = useState<BpmFormRecord[]>([]);
  const [users, setUsers] = useState<SimpleUserOption[]>([]);
  const [roles, setRoles] = useState<SimpleRoleOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BpmModelRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<BpmModelRecord | null>(null);

  const loadRefs = useCallback(async () => {
    const [catRes, formRes, userRes, roleRes] = await Promise.allSettled([
      axiosInstance.get<BpmCategorySimple[]>('/bpm/category/simple-list'),
      axiosInstance.get<{ items: BpmFormRecord[] }>('/bpm/form', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get<{ items: SimpleUserOption[] }>('/system/user', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get<{ items: SimpleRoleOption[] }>('/system/role', { params: { page: 1, pageSize: 100 } }),
    ]);
    if (catRes.status === 'fulfilled') setCategories(Array.isArray(catRes.value.data) ? catRes.value.data : []);
    if (formRes.status === 'fulfilled') setForms(formRes.value.data?.items || []);
    if (userRes.status === 'fulfilled') setUsers(userRes.value.data?.items || []);
    if (roleRes.status === 'fulfilled') setRoles(roleRes.value.data?.items || []);
  }, []);

  const fetchList = useCallback(async (p = page, ps = pageSize, f = filters) => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page: p, pageSize: ps };
      if (f.key?.trim()) params.key = f.key.trim();
      if (f.name?.trim()) params.name = f.name.trim();
      if (f.categoryCode) params.categoryCode = f.categoryCode;
      if (f.status) params.status = f.status;
      const res = await axiosInstance.get<{ items: BpmModelRecord[]; total: number }>('/bpm/model', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载流程模型失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters]);

  useEffect(() => {
    if (active) {
      loadRefs();
      fetchList(page, pageSize, filters);
    }
  }, [active, categoryVersion, loadRefs, fetchList, page, pageSize, filters]);

  const openDetail = async (id: number) => {
    try {
      const res = await axiosInstance.get<BpmModelRecord>(`/bpm/model/${id}`);
      setDetail(res.data);
      setDetailOpen(true);
    } catch (err: any) {
      message.error(err?.message || '获取流程模型详情失败');
    }
  };

  const openEdit = async (record: BpmModelRecord) => {
    try {
      const res = await axiosInstance.get<BpmModelRecord>(`/bpm/model/${record.id}`);
      setEditing(res.data || record);
      setModalOpen(true);
    } catch (err: any) {
      message.error(err?.message || '读取模型详情失败');
    }
  };

  const handleDeploy = async (id: number) => {
    try {
      await axiosInstance.post(`/bpm/model/${id}/deploy`);
      message.success('流程模型发布部署成功');
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      message.error(err?.message || '部署失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/bpm/model/${id}`);
      message.success('删除流程模型成功');
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const catMap = new Map(categories.map((c) => [c.code, c.name]));

  const columns: ColumnsType<BpmModelRecord> = [
    { title: '编号', dataIndex: 'id', width: 70 },
    { title: '流程标识', dataIndex: 'key', width: 150, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '流程名称', dataIndex: 'name', width: 160 },
    { title: '分类', dataIndex: 'categoryCode', width: 130, render: (c: string) => catMap.get(c) || c },
    { title: '版本', dataIndex: 'version', width: 80, render: (v: number) => <Tag color="purple">v{v}</Tag> },
    {
      title: '部署状态', dataIndex: 'deployed', width: 100,
      render: (d: boolean) => <Tag color={d ? 'success' : 'warning'}>{d ? '已部署' : '未部署'}</Tag>,
    },
    {
      title: '节点数', dataIndex: 'nodes', width: 90,
      render: (nodes: any[]) => `${Array.isArray(nodes) ? nodes.length : 0} 步`,
    },
    {
      title: '状态', dataIndex: 'status', width: 80,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'success' : 'error'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '更新时间', dataIndex: 'updatedAt', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 260, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openDetail(record.id)}>详情</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title="确认发布部署该流程模型？" description={record.deployed ? '重新部署将递增版本号。' : '部署后即可在流程实例页发起审批。'} onConfirm={() => handleDeploy(record.id)} okText="部署" cancelText="取消">
            <Button type="link" size="small" icon={<CloudUploadOutlined />}>部署</Button>
          </Popconfirm>
          <Popconfirm title="确认删除该流程模型？" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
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
          <Form.Item name="key"><Input placeholder="流程标识" allowClear style={{ width: 130 }} /></Form.Item>
          <Form.Item name="name"><Input placeholder="流程名称" allowClear style={{ width: 140 }} /></Form.Item>
          <Form.Item name="categoryCode">
            <Select placeholder="流程分类" allowClear style={{ width: 140 }} options={categories.map((c) => ({ label: c.name, value: c.code }))} />
          </Form.Item>
          <Form.Item name="status"><Select placeholder="状态" allowClear style={{ width: 100 }} options={COMMON_STATUS_OPTIONS} /></Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button>
              <Button onClick={() => { searchForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => { loadRefs(); fetchList(page, pageSize, filters); }}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新增模型</Button>
        </Space>
      </div>
      <Table<BpmModelRecord>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1250 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <ModelEditModal open={modalOpen} editing={editing} categories={categories} forms={forms} users={users} roles={roles} onClose={() => setModalOpen(false)} onSuccess={() => fetchList(page, pageSize, filters)} />
      <Drawer title="流程模型详情与节点拓扑" open={detailOpen} onClose={() => setDetailOpen(false)} width={600}>
        {detail && (
          <Space direction="vertical" style={{ width: '100%' }} size={20}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="流程标识">{detail.key}</Descriptions.Item>
              <Descriptions.Item label="版本">v{detail.version}（{detail.deployed ? '已部署' : '未部署'}）</Descriptions.Item>
              <Descriptions.Item label="流程名称" span={2}>{detail.name}</Descriptions.Item>
              <Descriptions.Item label="流程分类">{catMap.get(detail.categoryCode) || detail.categoryCode}</Descriptions.Item>
              <Descriptions.Item label="绑定表单">{detail.formId ? `表单 #${detail.formId}` : '未绑定'}</Descriptions.Item>
              <Descriptions.Item label="说明" span={2}>{detail.description || '-'}</Descriptions.Item>
            </Descriptions>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 12 }}>流转节点定义</div>
              <Steps
                direction="vertical"
                size="small"
                current={detail.nodes?.length || 0}
                items={(detail.nodes || []).map((n) => ({
                  title: `${n.name} (${n.nodeKey})`,
                  description: `${NODE_TYPE_LABELS[n.type]} · ${n.type === 'APPROVE' ? APPROVE_TYPE_LABELS[n.approveType || 'OR'] + ' · ' : ''}${ASSIGNEE_TYPE_LABELS[n.assigneeType || 'USER']}${n.assigneeIds?.length ? ` [${n.assigneeIds.join(', ')}]` : ''}`,
                }))}
              />
            </div>
          </Space>
        )}
      </Drawer>
    </div>
  );
};
