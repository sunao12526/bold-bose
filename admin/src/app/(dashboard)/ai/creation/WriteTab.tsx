'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Input, Modal, Popconfirm, Select, Space, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CopyOutlined,
  DeleteOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { AiWriteRecord, SimpleAiModel, WRITE_TYPE_OPTIONS } from './types';
import { WriteGenerateModal } from './WriteGenerateModal';

interface Props {
  active: boolean;
  chatModels: SimpleAiModel[];
}

export const WriteTab: React.FC<Props> = ({ active, chatModels }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiWriteRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [typeFilter, setTypeFilter] = useState<number | undefined>();
  const [promptFilter, setPromptFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [viewing, setViewing] = useState<AiWriteRecord | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (typeFilter !== undefined) params.type = typeFilter;
      if (promptFilter.trim()) params.prompt = promptFilter.trim();
      const res = await axiosInstance.get<{ items: AiWriteRecord[]; total: number }>(
        '/ai/write/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载 AI 写作记录失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, typeFilter, promptFilter, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/write/${id}`);
      message.success('写作记录已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除写作记录失败');
    }
  };

  const handleCopy = async (text?: string | null) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      message.success('已复制到剪贴板');
    } catch {
      message.warning('复制失败，请手动选中复制');
    }
  };

  const columns: ColumnsType<AiWriteRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '模式',
      dataIndex: 'type',
      width: 95,
      render: (t: number) => <Tag color={t === 2 ? 'purple' : 'blue'}>{t === 2 ? '智能回复' : '文案撰写'}</Tag>,
    },
    {
      title: '模型',
      dataIndex: 'model',
      width: 150,
      ellipsis: true,
      render: (v?: string | null, r?: AiWriteRecord) => v ? `${r?.platform || ''} / ${v}` : '-',
    },
    {
      title: '写作提示词',
      dataIndex: 'prompt',
      width: 240,
      ellipsis: true,
      render: (v: string) => <Tooltip title={v}><span>{v}</span></Tooltip>,
    },
    {
      title: '生成结果',
      dataIndex: 'generatedContent',
      ellipsis: true,
      render: (v?: string | null, r?: AiWriteRecord) =>
        r?.errorMessage ? (
          <Tag color="error">失败: {r.errorMessage}</Tag>
        ) : v ? (
          <Tooltip title={v}><span>{v}</span></Tooltip>
        ) : (
          '-'
        ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 170,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setViewing(record)}>查看</Button>
          {record.generatedContent && (
            <Button type="link" size="small" icon={<CopyOutlined />} onClick={() => handleCopy(record.generatedContent)}>复制</Button>
          )}
          <Popconfirm title="确认删除该写作记录？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select placeholder="写作模式" allowClear style={{ width: 130 }} value={typeFilter} options={WRITE_TYPE_OPTIONS} onChange={(v) => { setTypeFilter(v); setPage(1); }} />
        <Input placeholder="搜索提示词关键词" allowClear style={{ width: 220 }} value={promptFilter} onChange={(e) => { setPromptFilter(e.target.value); setPage(1); }} prefix={<SearchOutlined />} />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>新建 AI 写作</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1120 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />

      <WriteGenerateModal
        open={createOpen}
        chatModels={chatModels}
        onCancel={() => setCreateOpen(false)}
        onSuccess={(rec) => { setCreateOpen(false); fetchList(); setViewing(rec); }}
      />

      <Modal
        title={`写作详情 (#${viewing?.id || ''})`}
        open={!!viewing}
        onCancel={() => setViewing(null)}
        footer={[
          <Button key="copy" icon={<CopyOutlined />} onClick={() => handleCopy(viewing?.generatedContent)} disabled={!viewing?.generatedContent}>
            复制生成内容
          </Button>,
          <Button key="close" type="primary" onClick={() => setViewing(null)}>关闭</Button>,
        ]}
        width={720}
      >
        {viewing && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div><strong>提示词：</strong><div style={{ whiteSpace: 'pre-wrap', marginTop: 4, color: '#595959' }}>{viewing.prompt}</div></div>
            {viewing.originalContent && (
              <div><strong>原文内容：</strong><div style={{ whiteSpace: 'pre-wrap', marginTop: 4, background: '#fafafa', padding: 10, borderRadius: 6 }}>{viewing.originalContent}</div></div>
            )}
            <div>
              <strong>生成文案：</strong>
              <div style={{ whiteSpace: 'pre-wrap', marginTop: 4, background: '#f6ffed', border: '1px solid #b7eb8f', padding: 12, borderRadius: 6, maxHeight: 360, overflowY: 'auto', lineHeight: 1.7 }}>
                {viewing.generatedContent || viewing.errorMessage || '暂无内容'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
