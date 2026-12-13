'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Switch, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  AI_PLATFORM_OPTIONS,
  AiModelRecord,
  CommonStatus,
  MODEL_TYPE_OPTIONS,
  STATUS_OPTIONS,
  SimpleAiApiKey,
  getModelTypeMeta,
  getPlatformMeta,
} from './types';
import { ModelModal } from './ModelModal';

interface Props {
  active: boolean;
  keyRefreshSignal: number;
}

export const ModelTab: React.FC<Props> = ({ active, keyRefreshSignal }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiModelRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [apiKeys, setApiKeys] = useState<SimpleAiApiKey[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameFilter, setNameFilter] = useState('');
  const [modelFilter, setModelFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string | undefined>();
  const [typeFilter, setTypeFilter] = useState<number | undefined>();
  const [statusFilter, setStatusFilter] = useState<CommonStatus | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AiModelRecord | null>(null);

  const keyMap = useMemo(() => {
    const map = new Map<number, SimpleAiApiKey>();
    apiKeys.forEach((k) => map.set(k.id, k));
    return map;
  }, [apiKeys]);

  const loadApiKeys = useCallback(async () => {
    try {
      const res = await axiosInstance.get<SimpleAiApiKey[]>('/ai/api-key/simple-list');
      setApiKeys(Array.isArray(res.data) ? res.data : []);
    } catch {
      // 忽略精简密钥列表拉取失败
    }
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (modelFilter.trim()) params.model = modelFilter.trim();
      if (platformFilter) params.platform = platformFilter;
      if (typeFilter !== undefined) params.type = typeFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await axiosInstance.get<{ items: AiModelRecord[]; total: number }>(
        '/ai/model/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载 AI 模型列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, nameFilter, modelFilter, platformFilter, typeFilter, statusFilter, message]);

  useEffect(() => {
    if (active) {
      loadApiKeys();
      fetchList();
    }
  }, [active, keyRefreshSignal, loadApiKeys, fetchList]);

  const handleToggleStatus = async (record: AiModelRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/ai/model/${record.id}`, { status: checked ? 'ENABLE' : 'DISABLE' });
      message.success(checked ? '模型已启用' : '模型已停用');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '更新模型状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/model/${id}`);
      message.success('AI 模型已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除 AI 模型失败');
    }
  };

  const columns: ColumnsType<AiModelRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    { title: '模型名称', dataIndex: 'name', width: 150, ellipsis: true },
    { title: '模型标识', dataIndex: 'model', width: 170, render: (v: string) => <code>{v}</code> },
    {
      title: '平台',
      dataIndex: 'platform',
      width: 130,
      render: (val: string) => {
        const meta = getPlatformMeta(val);
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 140,
      render: (val: number) => {
        const meta = getModelTypeMeta(val);
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '关联密钥',
      dataIndex: 'keyId',
      width: 150,
      ellipsis: true,
      render: (keyId: number) => keyMap.get(keyId)?.name || `密钥 #${keyId}`,
    },
    {
      title: '参数配置',
      key: 'params',
      width: 190,
      render: (_, r) => (
        <span style={{ fontSize: 12, color: '#595959' }}>
          温度:{r.temperature ?? '-'} / Token:{r.maxTokens ?? '-'} / 上下文:{r.maxContexts}
        </span>
      ),
    },
    { title: '排序', dataIndex: 'sort', width: 70 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 95,
      render: (val: CommonStatus, record) => (
        <Switch
          size="small"
          checked={val === 'ENABLE'}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={(checked) => handleToggleStatus(record, checked)}
        />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 130,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(record); setModalOpen(true); }}>
            编辑
          </Button>
          <Popconfirm title="确认删除该 AI 模型？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input placeholder="模型名称" allowClear style={{ width: 150 }} value={nameFilter} onChange={(e) => { setNameFilter(e.target.value); setPage(1); }} prefix={<SearchOutlined />} />
        <Input placeholder="模型标识" allowClear style={{ width: 150 }} value={modelFilter} onChange={(e) => { setModelFilter(e.target.value); setPage(1); }} />
        <Select placeholder="平台" allowClear style={{ width: 150 }} value={platformFilter} options={AI_PLATFORM_OPTIONS.map((p) => ({ label: p.label, value: p.value }))} onChange={(v) => { setPlatformFilter(v); setPage(1); }} />
        <Select placeholder="类型" allowClear style={{ width: 165 }} value={typeFilter} options={MODEL_TYPE_OPTIONS.map((t) => ({ label: t.label, value: t.value }))} onChange={(v) => { setTypeFilter(v); setPage(1); }} />
        <Select placeholder="状态" allowClear style={{ width: 100 }} value={statusFilter} options={STATUS_OPTIONS} onChange={(v) => { setStatusFilter(v); setPage(1); }} />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新增 AI 模型</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1250 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />

      <ModelModal open={modalOpen} editing={editing} apiKeys={apiKeys} onCancel={() => setModalOpen(false)} onSuccess={() => { setModalOpen(false); fetchList(); }} />
    </div>
  );
};
