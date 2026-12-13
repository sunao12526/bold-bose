'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Switch, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { AiKnowledgeRecord, CommonStatus, SimpleAiModel } from './types';
import { KnowledgeModal } from './KnowledgeModal';

interface Props {
  active: boolean;
  embeddingModels: SimpleAiModel[];
  onChanged: () => void;
  onOpenDocuments: (knowledgeId: number) => void;
  onOpenRetrieval: (knowledgeId: number) => void;
}

export const KnowledgeTab: React.FC<Props> = ({
  active,
  embeddingModels,
  onChanged,
  onOpenDocuments,
  onOpenRetrieval,
}) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiKnowledgeRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameFilter, setNameFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<CommonStatus | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AiKnowledgeRecord | null>(null);

  const modelMap = useMemo(() => {
    const map = new Map<number, SimpleAiModel>();
    embeddingModels.forEach((m) => map.set(m.id, m));
    return map;
  }, [embeddingModels]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (statusFilter) params.status = statusFilter;
      const res = await axiosInstance.get<{ items: AiKnowledgeRecord[]; total: number }>(
        '/ai/knowledge/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载知识库列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, nameFilter, statusFilter, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const handleToggleStatus = async (record: AiKnowledgeRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/ai/knowledge/${record.id}`, { status: checked ? 'ENABLE' : 'DISABLE' });
      message.success(checked ? '知识库已启用' : '知识库已停用');
      fetchList();
      onChanged();
    } catch (err: any) {
      message.error(err?.message || '更新知识库状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/knowledge/${id}`);
      message.success('知识库已删除');
      fetchList();
      onChanged();
    } catch (err: any) {
      message.error(err?.message || '删除知识库失败');
    }
  };

  const columns: ColumnsType<AiKnowledgeRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    { title: '知识库名称', dataIndex: 'name', width: 180, ellipsis: true },
    { title: '描述', dataIndex: 'description', ellipsis: true, render: (v?: string | null) => v || '-' },
    {
      title: '向量模型',
      dataIndex: 'embeddingModelId',
      width: 155,
      ellipsis: true,
      render: (id?: number | null) =>
        id ? modelMap.get(id)?.name || `模型 #${id}` : <Tag>内置分词召回</Tag>,
    },
    {
      title: '检索参数',
      key: 'retrieval',
      width: 160,
      render: (_, r) => <span style={{ fontSize: 12 }}>TopK: {r.topK} / 阈值: {r.similarityThreshold}</span>,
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
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 270,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => onOpenDocuments(record.id)}>文档</Button>
          <Button type="link" size="small" icon={<ExperimentOutlined />} onClick={() => onOpenRetrieval(record.id)}>检索</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(record); setModalOpen(true); }}>编辑</Button>
          <Popconfirm title="确认删除该知识库及其全部文档与分段？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input placeholder="搜索知识库名称" allowClear style={{ width: 200 }} value={nameFilter} onChange={(e) => { setNameFilter(e.target.value); setPage(1); }} prefix={<SearchOutlined />} />
        <Select placeholder="状态" allowClear style={{ width: 110 }} value={statusFilter} options={[{ label: '启用', value: 'ENABLE' }, { label: '停用', value: 'DISABLE' }]} onChange={(v) => { setStatusFilter(v); setPage(1); }} />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新建知识库</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1180 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />

      <KnowledgeModal
        open={modalOpen}
        editing={editing}
        embeddingModels={embeddingModels}
        onCancel={() => setModalOpen(false)}
        onSuccess={() => { setModalOpen(false); fetchList(); onChanged(); }}
      />
    </div>
  );
};
