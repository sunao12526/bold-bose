'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, Descriptions, Drawer, Form, Image, Input, Popconfirm, Segmented, Select, Space, Switch, Table, Tag, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { GOVIEW_STATUS_OPTIONS, GoViewProjectRecord, GoViewStatus } from './types';
import { ProjectEditModal } from './ProjectEditModal';

interface Props {
  active: boolean;
}

export const ProjectListTab: React.FC<Props> = ({ active }) => {
  const [searchForm] = Form.useForm();
  const [scope, setScope] = useState<'all' | 'my'>('all');
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<GoViewProjectRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ name?: string; status?: GoViewStatus }>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GoViewProjectRecord | null>(null);
  const [detail, setDetail] = useState<GoViewProjectRecord | null>(null);

  const fetchList = useCallback(async (p = page, ps = pageSize, f = filters, sc = scope) => {
    setLoading(true);
    try {
      const endpoint = sc === 'my' ? '/report/go-view/project/my-page' : '/report/go-view/project/page';
      const params: Record<string, unknown> = { page: p, pageSize: ps };
      if (f.name?.trim()) params.name = f.name.trim();
      if (f.status) params.status = f.status;
      const res = await axiosInstance.get<{ items: GoViewProjectRecord[]; total: number }>(endpoint, { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载 GoView 大屏项目失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, scope]);

  useEffect(() => {
    if (active) fetchList(page, pageSize, filters, scope);
  }, [active, fetchList, page, pageSize, filters, scope]);

  const handleTogglePublish = async (record: GoViewProjectRecord, checked: boolean) => {
    const nextStatus: GoViewStatus = checked ? 'ENABLE' : 'DISABLE';
    try {
      await axiosInstance.put('/report/go-view/project/update', { id: record.id, status: nextStatus });
      message.success(checked ? '大屏项目已发布' : '大屏项目已取消发布');
      fetchList(page, pageSize, filters, scope);
    } catch (err: any) {
      message.error(err?.message || '切换发布状态失败');
    }
  };

  const openDetail = async (id: number) => {
    try {
      const res = await axiosInstance.get<GoViewProjectRecord>(`/report/go-view/project/${id}`);
      setDetail(res.data);
    } catch (err: any) {
      message.error(err?.message || '获取大屏项目详情失败');
    }
  };

  const openEdit = async (record: GoViewProjectRecord) => {
    try {
      const res = await axiosInstance.get<GoViewProjectRecord>(`/report/go-view/project/${record.id}`);
      setEditing(res.data || record);
      setModalOpen(true);
    } catch (err: any) {
      message.error(err?.message || '读取大屏项目失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/report/go-view/project/${id}`);
      message.success('删除大屏项目成功');
      fetchList(page, pageSize, filters, scope);
    } catch (err: any) {
      message.error(err?.message || '删除大屏项目失败');
    }
  };

  const columns: ColumnsType<GoViewProjectRecord> = [
    { title: '编号', dataIndex: 'id', width: 75 },
    {
      title: '封面', dataIndex: 'picUrl', width: 90,
      render: (url?: string | null) => url ? <Image src={url} width={56} height={36} style={{ objectFit: 'cover', borderRadius: 4 }} /> : <Tag>无封面</Tag>,
    },
    { title: '大屏名称', dataIndex: 'name', width: 200, ellipsis: true },
    {
      title: '发布状态', dataIndex: 'status', width: 130,
      render: (status: GoViewStatus, record) => (
        <Switch
          checked={status === 'ENABLE'}
          checkedChildren="已发布"
          unCheckedChildren="草稿"
          onChange={(checked) => handleTogglePublish(record, checked)}
        />
      ),
    },
    { title: '创建人', dataIndex: 'creatorId', width: 95, render: (id: number) => `用户 #${id}` },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '更新时间', dataIndex: 'updatedAt', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 210, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openDetail(record.id)}>配置</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除该大屏项目？" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const formatContent = (raw?: string | null) => {
    if (!raw) return '暂无配置内容';
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Space wrap>
          <Segmented
            value={scope}
            onChange={(val) => { setScope(val as 'all' | 'my'); setPage(1); }}
            options={[{ label: '全部大屏', value: 'all' }, { label: '我创建的', value: 'my' }]}
          />
          <Form form={searchForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
            <Form.Item name="name"><Input placeholder="项目名称" allowClear style={{ width: 160 }} /></Form.Item>
            <Form.Item name="status"><Select placeholder="发布状态" allowClear style={{ width: 130 }} options={GOVIEW_STATUS_OPTIONS} /></Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button>
                <Button onClick={() => { searchForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
              </Space>
            </Form.Item>
          </Form>
        </Space>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize, filters, scope)}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新建大屏</Button>
        </Space>
      </div>
      <Table<GoViewProjectRecord>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1120 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <ProjectEditModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSuccess={() => fetchList(page, pageSize, filters, scope)} />
      <Drawer title="大屏项目详情与 JSON 配置" open={Boolean(detail)} onClose={() => setDetail(null)} width={640}>
        {detail && (
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="项目编号">{detail.id}</Descriptions.Item>
              <Descriptions.Item label="发布状态">
                <Tag color={detail.status === 'ENABLE' ? 'success' : 'default'}>{detail.status === 'ENABLE' ? '已发布' : '未发布'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="项目名称" span={2}>{detail.name}</Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{detail.remark || '-'}</Descriptions.Item>
            </Descriptions>
            {detail.picUrl && <Image src={detail.picUrl} style={{ maxHeight: 200, borderRadius: 6 }} />}
            <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, maxHeight: 420, overflow: 'auto', fontSize: 12, margin: 0 }}>
              {formatContent(detail.content)}
            </pre>
          </Space>
        )}
      </Drawer>
    </div>
  );
};
