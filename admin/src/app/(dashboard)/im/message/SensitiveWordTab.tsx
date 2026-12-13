'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Switch, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { CommonStatus, ImSensitiveWordRecord } from './types';
import { SensitiveWordModal } from './SensitiveWordModal';
import { SensitiveWordTestCard } from './SensitiveWordTestCard';

interface Props {
  active: boolean;
  onStatsChanged: () => void;
}

export const SensitiveWordTab: React.FC<Props> = ({ active, onStatsChanged }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<ImSensitiveWordRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [wordFilter, setWordFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<CommonStatus | undefined>();
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ImSensitiveWordRecord | null>(null);
  const [refreshSignal, setRefreshSignal] = useState(0);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (wordFilter.trim()) params.word = wordFilter.trim();
      if (statusFilter) params.status = statusFilter;
      const res = await axiosInstance.get<{ items: ImSensitiveWordRecord[]; total: number }>(
        '/im/sensitive-word/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载敏感词列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, wordFilter, statusFilter, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const handleToggleStatus = async (record: ImSensitiveWordRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/im/sensitive-word/${record.id}`, {
        word: record.word,
        replaceTo: record.replaceTo,
        status: checked ? 'ENABLE' : 'DISABLE',
      });
      message.success(checked ? '敏感词已启用' : '敏感词已停用');
      fetchList();
      setRefreshSignal((s) => s + 1);
    } catch (err: any) {
      message.error(err?.message || '切换敏感词状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/im/sensitive-word/${id}`);
      message.success('敏感词已删除');
      fetchList();
      setRefreshSignal((s) => s + 1);
      onStatsChanged();
    } catch (err: any) {
      message.error(err?.message || '删除敏感词失败');
    }
  };

  const columns: ColumnsType<ImSensitiveWordRecord> = [
    { title: 'ID', dataIndex: 'id', width: 75 },
    {
      title: '敏感词',
      dataIndex: 'word',
      width: 220,
      render: (w: string) => <Tag color="red">{w}</Tag>,
    },
    {
      title: '替换为',
      dataIndex: 'replaceTo',
      width: 140,
      render: (val: string) => <Tag>{val || '***'}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (val: CommonStatus, r) => (
        <Switch
          size="small"
          checked={val === 'ENABLE'}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={(c) => handleToggleStatus(r, c)}
        />
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 175,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => { setEditing(r); setModalOpen(true); }}
          >
            编辑
          </Button>
          <Popconfirm title="确认删除该敏感词？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          placeholder="搜索敏感词"
          allowClear
          style={{ width: 200 }}
          value={wordFilter}
          onChange={(e) => { setWordFilter(e.target.value); setPage(1); }}
          prefix={<SearchOutlined />}
        />
        <Select<CommonStatus>
          allowClear
          placeholder="启用状态"
          style={{ width: 120 }}
          value={statusFilter}
          onChange={(v) => { setStatusFilter(v); setPage(1); }}
          options={[
            { label: '启用', value: 'ENABLE' },
            { label: '停用', value: 'DISABLE' },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={() => { fetchList(); setRefreshSignal((s) => s + 1); }}>
          刷新
        </Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
          新增敏感词
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 860 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条敏感词`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />

      <SensitiveWordTestCard active={active} refreshSignal={refreshSignal} />

      <SensitiveWordModal
        open={modalOpen}
        editing={editing}
        onCancel={() => setModalOpen(false)}
        onSuccess={() => {
          setModalOpen(false);
          fetchList();
          setRefreshSignal((s) => s + 1);
          onStatsChanged();
        }}
      />
    </div>
  );
};
