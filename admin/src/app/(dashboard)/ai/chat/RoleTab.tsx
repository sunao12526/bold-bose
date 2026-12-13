'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Avatar, Button, Input, Popconfirm, Select, Space, Switch, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  MessageOutlined,
  PlusOutlined,
  ReloadOutlined,
  RobotOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { AiChatRoleRecord, CommonStatus, SimpleAiModel } from './types';
import { RoleModal } from './RoleModal';

interface Props {
  active: boolean;
  models: SimpleAiModel[];
  onStartChatWithRole: (role: AiChatRoleRecord) => void;
}

export const RoleTab: React.FC<Props> = ({ active, models, onStartChatWithRole }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiChatRoleRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameFilter, setNameFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>();
  const [statusFilter, setStatusFilter] = useState<CommonStatus | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AiChatRoleRecord | null>(null);

  const modelMap = useMemo(() => {
    const map = new Map<number, SimpleAiModel>();
    models.forEach((m) => map.set(m.id, m));
    return map;
  }, [models]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await axiosInstance.get<string[]>('/ai/chat/role/category-list');
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch {
      // 忽略分类列表拉取失败
    }
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await axiosInstance.get<{ items: AiChatRoleRecord[]; total: number }>(
        '/ai/chat/role/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载 AI 角色列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, nameFilter, categoryFilter, statusFilter, message]);

  useEffect(() => {
    if (active) {
      loadCategories();
      fetchList();
    }
  }, [active, loadCategories, fetchList]);

  const handleToggleStatus = async (record: AiChatRoleRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/ai/chat/role/${record.id}`, { status: checked ? 'ENABLE' : 'DISABLE' });
      message.success(checked ? '角色已启用' : '角色已停用');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '切换角色状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/chat/role/${id}`);
      message.success('AI 角色已删除');
      fetchList();
      loadCategories();
    } catch (err: any) {
      message.error(err?.message || '删除 AI 角色失败');
    }
  };

  const columns: ColumnsType<AiChatRoleRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '角色名称',
      dataIndex: 'name',
      width: 180,
      render: (name: string, r) => (
        <Space>
          <Avatar size="small" src={r.avatar || undefined} icon={<RobotOutlined />} />
          <span>{name}</span>
        </Space>
      ),
    },
    {
      title: '分类',
      dataIndex: 'category',
      width: 115,
      render: (val?: string | null) => (val ? <Tag color="blue">{val}</Tag> : '-'),
    },
    {
      title: '绑定模型',
      dataIndex: 'modelId',
      width: 155,
      ellipsis: true,
      render: (id?: number | null) =>
        id ? modelMap.get(id)?.name || `模型 #${id}` : <span style={{ color: '#bfbfbf' }}>默认模型</span>,
    },
    {
      title: '系统提示词',
      dataIndex: 'systemMessage',
      ellipsis: true,
      render: (val?: string | null) =>
        val ? <Tooltip title={val}><span>{val}</span></Tooltip> : '-',
    },
    {
      title: '可见性',
      dataIndex: 'publicStatus',
      width: 85,
      render: (pub: boolean) => <Tag color={pub ? 'green' : 'default'}>{pub ? '公开' : '私有'}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (val: CommonStatus, record) => (
        <Switch size="small" checked={val === 'ENABLE'} checkedChildren="启用" unCheckedChildren="停用" onChange={(c) => handleToggleStatus(record, c)} />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 210,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<MessageOutlined />} onClick={() => onStartChatWithRole(record)}>
            发起对话
          </Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(record); setModalOpen(true); }}>
            编辑
          </Button>
          <Popconfirm title="确认删除该 AI 角色？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input placeholder="搜索角色名称" allowClear style={{ width: 180 }} value={nameFilter} onChange={(e) => { setNameFilter(e.target.value); setPage(1); }} prefix={<SearchOutlined />} />
        <Select placeholder="角色分类" allowClear style={{ width: 150 }} value={categoryFilter} options={categories.map((c) => ({ label: c, value: c }))} onChange={(v) => { setCategoryFilter(v); setPage(1); }} />
        <Select placeholder="状态" allowClear style={{ width: 110 }} value={statusFilter} options={[{ label: '启用', value: 'ENABLE' }, { label: '停用', value: 'DISABLE' }]} onChange={(v) => { setStatusFilter(v); setPage(1); }} />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新增 AI 角色</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1120 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />

      <RoleModal open={modalOpen} editing={editing} models={models} onCancel={() => setModalOpen(false)} onSuccess={() => { setModalOpen(false); fetchList(); loadCategories(); }} />
    </div>
  );
};
