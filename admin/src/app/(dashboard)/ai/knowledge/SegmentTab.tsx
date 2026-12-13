'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Switch, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  AiKnowledgeDocumentRecord,
  AiKnowledgeSegmentRecord,
  CommonStatus,
  SimpleAiKnowledge,
} from './types';
import { SegmentModal } from './SegmentModal';

interface Props {
  active: boolean;
  knowledges: SimpleAiKnowledge[];
  knowledgeId?: number;
  documentId?: number;
  onSelectKnowledge: (id?: number) => void;
  onSelectDocument: (id?: number) => void;
}

export const SegmentTab: React.FC<Props> = ({
  active,
  knowledges,
  knowledgeId,
  documentId,
  onSelectKnowledge,
  onSelectDocument,
}) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiKnowledgeSegmentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState<AiKnowledgeDocumentRecord[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [contentFilter, setContentFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AiKnowledgeSegmentRecord | null>(null);

  const docMap = useMemo(() => {
    const map = new Map<number, AiKnowledgeDocumentRecord>();
    documents.forEach((d) => map.set(d.id, d));
    return map;
  }, [documents]);

  const loadDocuments = useCallback(async () => {
    if (!knowledgeId) {
      setDocuments([]);
      return;
    }
    try {
      const res = await axiosInstance.get<{ items: AiKnowledgeDocumentRecord[] }>(
        '/ai/knowledge/document/page',
        { params: { knowledgeId, page: 1, pageSize: 100 } },
      );
      setDocuments(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch {
      setDocuments([]);
    }
  }, [knowledgeId]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (knowledgeId) params.knowledgeId = knowledgeId;
      if (documentId) params.documentId = documentId;
      if (contentFilter.trim()) params.content = contentFilter.trim();
      const res = await axiosInstance.get<{ items: AiKnowledgeSegmentRecord[]; total: number }>(
        '/ai/knowledge/segment/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载分段列表失败');
    } finally {
      setLoading(false);
    }
  }, [knowledgeId, documentId, contentFilter, page, pageSize, message]);

  useEffect(() => {
    if (active) {
      loadDocuments();
      fetchList();
    }
  }, [active, loadDocuments, fetchList]);

  const handleToggleStatus = async (record: AiKnowledgeSegmentRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/ai/knowledge/segment/${record.id}`, {
        status: checked ? 'ENABLE' : 'DISABLE',
      });
      message.success(checked ? '分段已启用' : '分段已停用');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '切换分段状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/knowledge/segment/${id}`);
      message.success('分段已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除分段失败');
    }
  };

  const columns: ColumnsType<AiKnowledgeSegmentRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '所属文档',
      dataIndex: 'documentId',
      width: 170,
      ellipsis: true,
      render: (id: number) => docMap.get(id)?.name || `文档 #${id}`,
    },
    {
      title: '分段内容',
      dataIndex: 'content',
      ellipsis: true,
      render: (val: string) => <Tooltip title={val}><span>{val}</span></Tooltip>,
    },
    { title: '字数', dataIndex: 'contentLength', width: 80 },
    {
      title: '召回次数',
      dataIndex: 'retrievalCount',
      width: 90,
      render: (c: number) => <Tag color="blue">{c}</Tag>,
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
      width: 130,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(record); setModalOpen(true); }}>编辑</Button>
          <Popconfirm title="确认删除该分段？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          placeholder="筛选知识库"
          allowClear
          style={{ width: 210 }}
          value={knowledgeId}
          options={knowledges.map((k) => ({ label: `${k.name} (#${k.id})`, value: k.id }))}
          onChange={(v) => { onSelectKnowledge(v); onSelectDocument(undefined); setPage(1); }}
        />
        <Select
          placeholder="筛选文档"
          allowClear
          disabled={!knowledgeId}
          style={{ width: 210 }}
          value={documentId}
          options={documents.map((d) => ({ label: `${d.name} (#${d.id})`, value: d.id }))}
          onChange={(v) => { onSelectDocument(v); setPage(1); }}
        />
        <Input placeholder="搜索分段关键词" allowClear style={{ width: 200 }} value={contentFilter} onChange={(e) => { setContentFilter(e.target.value); setPage(1); }} prefix={<SearchOutlined />} />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} disabled={!knowledgeId || documents.length === 0} onClick={() => { setEditing(null); setModalOpen(true); }}>
          新增分段
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1020 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />

      <SegmentModal
        open={modalOpen}
        editing={editing}
        knowledgeId={knowledgeId}
        defaultDocumentId={documentId}
        documents={documents}
        onCancel={() => setModalOpen(false)}
        onSuccess={() => { setModalOpen(false); fetchList(); }}
      />
    </div>
  );
};
