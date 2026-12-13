'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  PushpinOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  ANNOUNCEMENT_TYPE_OPTIONS,
  formatDateTime,
  getAnnouncementStatusMeta,
  getAnnouncementTypeMeta,
  getUserDisplay,
  OaAnnouncement,
  SimpleUser,
} from './types';
import { AnnouncementModal } from './AnnouncementModal';
import { AnnouncementDetailDrawer } from './AnnouncementDetailDrawer';

interface Props {
  active: boolean;
  userMap: Record<number, SimpleUser>;
  onDataChanged: () => void;
}

export const AnnouncementTab: React.FC<Props> = ({ active, userMap, onDataChanged }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<OaAnnouncement[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [titleKw, setTitleKw] = useState('');
  const [typeFilter, setTypeFilter] = useState<number | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OaAnnouncement | null>(null);
  const [viewing, setViewing] = useState<OaAnnouncement | null>(null);

  const loadList = useCallback(
    async (p = page, ps = pageSize) => {
      setLoading(true);
      try {
        const params: Record<string, any> = { page: p, pageSize: ps };
        if (titleKw.trim()) params.title = titleKw.trim();
        if (typeFilter !== undefined) params.type = typeFilter;
        const res = await axiosInstance.get('/oa/announcement/page', { params });
        setItems(Array.isArray(res.data?.items) ? res.data.items : []);
        setTotal(Number(res.data?.total ?? 0));
      } catch (err: any) {
        message.error(err?.message || '获取公告列表失败');
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, titleKw, typeFilter, message],
  );

  useEffect(() => {
    if (active) loadList(page, pageSize);
  }, [active, page, pageSize, loadList]);

  const handleQuickUpdate = async (record: OaAnnouncement, patch: { top?: boolean; status?: number }) => {
    try {
      await axiosInstance.put(`/oa/announcement/${record.id}`, {
        title: record.title,
        type: record.type,
        content: record.content,
        top: patch.top !== undefined ? patch.top : Boolean(record.top),
        status: patch.status !== undefined ? patch.status : record.status,
      });
      message.success('公告状态已更新');
      loadList(page, pageSize);
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '更新失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/oa/announcement/${id}`);
      message.success('公告已删除');
      loadList(page, pageSize);
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '删除公告失败');
    }
  };

  const columns: ColumnsType<OaAnnouncement> = [
    {
      title: '公告标题',
      dataIndex: 'title',
      ellipsis: true,
      render: (text: string, record) => (
        <Space size={6}>
          {record.top && <Tag color="red" icon={<PushpinOutlined />}>置顶</Tag>}
          <a onClick={() => setViewing(record)}>{text}</a>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 90,
      render: (val: number) => {
        const m = getAnnouncementTypeMeta(val);
        return <Tag color={m.color}>{m.label}</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 96,
      render: (val: number) => {
        const m = getAnnouncementStatusMeta(val);
        return <Tag color={m.color}>{m.label}</Tag>;
      },
    },
    { title: '发布人', dataIndex: 'creatorId', width: 140, render: (id: number) => getUserDisplay(id, userMap) },
    { title: '发布时间', dataIndex: 'publishAt', width: 160, render: (v: string | null) => formatDateTime(v) },
    {
      title: '操作',
      key: 'action',
      width: 260,
      render: (_, record) => (
        <Space size={4} wrap>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setViewing(record)}>查看</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(record); setModalOpen(true); }}>编辑</Button>
          <Button type="link" size="small" onClick={() => handleQuickUpdate(record, { top: !record.top })}>
            {record.top ? '取消置顶' : '置顶'}
          </Button>
          <Button type="link" size="small" onClick={() => handleQuickUpdate(record, { status: record.status === 1 ? 0 : 1 })}>
            {record.status === 1 ? '转草稿' : '发布'}
          </Button>
          <Popconfirm title="确定删除该公告？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Input allowClear placeholder="按标题关键词搜索" style={{ width: 220 }} value={titleKw} onChange={(e) => setTitleKw(e.target.value)} onPressEnter={() => { setPage(1); loadList(1, pageSize); }} />
          <Select allowClear placeholder="公告类型" style={{ width: 130 }} value={typeFilter} onChange={(v) => { setTypeFilter(v); setPage(1); }} options={ANNOUNCEMENT_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          <Button icon={<SearchOutlined />} onClick={() => { setPage(1); loadList(1, pageSize); }}>查询</Button>
          <Button icon={<ReloadOutlined />} onClick={() => { setTitleKw(''); setTypeFilter(undefined); setPage(1); }}>重置</Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>发布公告</Button>
      </Space>
      <Table rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 860 }} pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条公告`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      <AnnouncementModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSuccess={() => { loadList(page, pageSize); onDataChanged(); }} />
      <AnnouncementDetailDrawer record={viewing} userMap={userMap} onClose={() => setViewing(null)} />
    </div>
  );
};
