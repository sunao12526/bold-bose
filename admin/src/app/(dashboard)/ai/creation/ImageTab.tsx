'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Image, Input, Popconfirm, Select, Space, Switch, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { AiImageRecord, IMAGE_STATUS_MAP, SimpleAiModel } from './types';
import { ImageDrawModal } from './ImageDrawModal';

interface Props {
  active: boolean;
  imageModels: SimpleAiModel[];
}

export const ImageTab: React.FC<Props> = ({ active, imageModels }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiImageRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [promptFilter, setPromptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | undefined>();
  const [drawOpen, setDrawOpen] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (promptFilter.trim()) params.prompt = promptFilter.trim();
      if (statusFilter !== undefined) params.status = statusFilter;
      const res = await axiosInstance.get<{ items: AiImageRecord[]; total: number }>(
        '/ai/image/my-page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载 AI 绘图记录失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, promptFilter, statusFilter, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const handleTogglePublic = async (record: AiImageRecord) => {
    try {
      await axiosInstance.put(`/ai/image/${record.id}/public`);
      message.success(record.publicStatus ? '已设为私密作品' : '已发布到公开画廊');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '切换公开状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/image/${id}`);
      message.success('绘图记录已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除绘图记录失败');
    }
  };

  const columns: ColumnsType<AiImageRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '作品预览',
      dataIndex: 'picUrl',
      width: 100,
      render: (url?: string | null) =>
        url ? (
          <Image src={url} alt="AI 绘图" width={64} height={64} style={{ objectFit: 'cover', borderRadius: 6 }} />
        ) : (
          <span style={{ color: '#bfbfbf', fontSize: 12 }}>无预览</span>
        ),
    },
    {
      title: '提示词',
      dataIndex: 'prompt',
      ellipsis: true,
      render: (v: string, r) => (
        <div>
          <Tooltip title={v}><span>{v}</span></Tooltip>
          {r.errorMessage && <div style={{ color: '#ff4d4f', fontSize: 12 }}>错误：{r.errorMessage}</div>}
        </div>
      ),
    },
    {
      title: '模型与尺寸',
      key: 'meta',
      width: 180,
      render: (_, r) => (
        <div style={{ fontSize: 12 }}>
          <div>{r.model || '-'}</div>
          <span style={{ color: '#8c8c8c' }}>{r.width} × {r.height}</span>
        </div>
      ),
    },
    {
      title: '任务状态',
      dataIndex: 'status',
      width: 105,
      render: (s: number) => {
        const meta = IMAGE_STATUS_MAP[s] || { label: `状态(${s})`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '公开画廊',
      dataIndex: 'publicStatus',
      width: 100,
      render: (pub: boolean, record) => (
        <Switch size="small" checked={pub} checkedChildren="公开" unCheckedChildren="私密" onChange={() => handleTogglePublic(record)} />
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
      width: 90,
      fixed: 'right',
      render: (_, record) => (
        <Popconfirm title="确认删除该绘图记录？" onConfirm={() => handleDelete(record.id)}>
          <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input placeholder="搜索绘图提示词" allowClear style={{ width: 220 }} value={promptFilter} onChange={(e) => { setPromptFilter(e.target.value); setPage(1); }} prefix={<SearchOutlined />} />
        <Select
          placeholder="任务状态"
          allowClear
          style={{ width: 130 }}
          value={statusFilter}
          options={[
            { label: '生成中 (10)', value: 10 },
            { label: '生成成功 (20)', value: 20 },
            { label: '生成失败 (30)', value: 30 },
          ]}
          onChange={(v) => { setStatusFilter(v); setPage(1); }}
        />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrawOpen(true)}>发起 AI 绘图</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1080 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />

      <ImageDrawModal open={drawOpen} imageModels={imageModels} onCancel={() => setDrawOpen(false)} onSuccess={() => { setDrawOpen(false); fetchList(); }} />
    </div>
  );
};
