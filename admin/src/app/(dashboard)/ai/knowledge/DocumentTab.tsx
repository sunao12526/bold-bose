'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Empty, Input, Modal, Popconfirm, Select, Space, Switch, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { AiKnowledgeDocumentRecord, CommonStatus, SimpleAiKnowledge } from './types';
import { DocumentModal } from './DocumentModal';

interface Props {
  active: boolean;
  knowledges: SimpleAiKnowledge[];
  knowledgeId?: number;
  onSelectKnowledge: (id?: number) => void;
  onOpenSegments: (knowledgeId: number, documentId: number) => void;
}

export const DocumentTab: React.FC<Props> = ({
  active,
  knowledges,
  knowledgeId,
  onSelectKnowledge,
  onOpenSegments,
}) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiKnowledgeDocumentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameFilter, setNameFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<AiKnowledgeDocumentRecord | null>(null);

  const fetchList = useCallback(async () => {
    if (!knowledgeId) {
      setItems([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const params: Record<string, unknown> = { knowledgeId, page, pageSize };
      if (nameFilter.trim()) params.name = nameFilter.trim();
      const res = await axiosInstance.get<{ items: AiKnowledgeDocumentRecord[]; total: number }>(
        '/ai/knowledge/document/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载文档列表失败');
    } finally {
      setLoading(false);
    }
  }, [knowledgeId, page, pageSize, nameFilter, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const handleToggleStatus = async (record: AiKnowledgeDocumentRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/ai/knowledge/document/${record.id}/status`, {
        status: checked ? 'ENABLE' : 'DISABLE',
      });
      message.success(checked ? '文档及关联分段已启用' : '文档及关联分段已停用');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '更新文档状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/knowledge/document/${id}`);
      message.success('文档已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除文档失败');
    }
  };

  const columns: ColumnsType<AiKnowledgeDocumentRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    { title: '文档名称', dataIndex: 'name', width: 220, ellipsis: true },
    { title: '字符数', dataIndex: 'contentLength', width: 90 },
    { title: '切片阈值', dataIndex: 'segmentMaxTokens', width: 95 },
    {
      title: '召回次数',
      dataIndex: 'retrievalCount',
      width: 95,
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
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setPreviewDoc(record)}>全文</Button>
          <Button type="link" size="small" icon={<UnorderedListOutlined />} onClick={() => onOpenSegments(record.knowledgeId, record.id)}>分段</Button>
          <Popconfirm title="确认删除该文档及其全部分段？" onConfirm={() => handleDelete(record.id)}>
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
          placeholder="请选择知识库"
          style={{ width: 240 }}
          value={knowledgeId}
          options={knowledges.map((k) => ({ label: `${k.name} (#${k.id})`, value: k.id }))}
          onChange={(v) => { onSelectKnowledge(v); setPage(1); }}
        />
        <Input placeholder="搜索文档名称" allowClear style={{ width: 200 }} value={nameFilter} onChange={(e) => { setNameFilter(e.target.value); setPage(1); }} prefix={<SearchOutlined />} />
        <Button icon={<ReloadOutlined />} onClick={fetchList} disabled={!knowledgeId}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} disabled={!knowledgeId} onClick={() => setModalOpen(true)}>
          上传 / 录入文档
        </Button>
      </Space>

      {!knowledgeId ? (
        <Empty description="请先在上方选择一个知识库" style={{ padding: '48px 0' }} />
      ) : (
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={items}
          scroll={{ x: 1080 }}
          pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        />
      )}

      <DocumentModal open={modalOpen} knowledgeId={knowledgeId} onCancel={() => setModalOpen(false)} onSuccess={() => { setModalOpen(false); fetchList(); }} />

      <Modal title={previewDoc?.name || '文档正文'} open={!!previewDoc} footer={null} onCancel={() => setPreviewDoc(null)} width={720}>
        {previewDoc?.url && <p style={{ fontSize: 12, color: '#8c8c8c' }}>原文链接：{previewDoc.url}</p>}
        <div style={{ maxHeight: 460, overflowY: 'auto', whiteSpace: 'pre-wrap', background: '#fafafa', padding: 12, borderRadius: 6, lineHeight: 1.7 }}>
          {previewDoc?.content}
        </div>
      </Modal>
    </div>
  );
};
