'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  App,
  Button,
  Input,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  AI_PLATFORM_OPTIONS,
  AiApiKeyRecord,
  CommonStatus,
  STATUS_OPTIONS,
  getPlatformMeta,
} from './types';
import { ApiKeyModal } from './ApiKeyModal';

interface Props {
  active: boolean;
  onKeysChanged?: () => void;
}

export const ApiKeyTab: React.FC<Props> = ({ active, onKeysChanged }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiApiKeyRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameFilter, setNameFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string | undefined>();
  const [statusFilter, setStatusFilter] = useState<CommonStatus | undefined>();
  const [visibleKeys, setVisibleKeys] = useState<Record<number, boolean>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AiApiKeyRecord | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (platformFilter) params.platform = platformFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await axiosInstance.get<{ items: AiApiKeyRecord[]; total: number }>(
        '/ai/api-key/page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载 API 密钥列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, nameFilter, platformFilter, statusFilter, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const handleToggleStatus = async (record: AiApiKeyRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/ai/api-key/${record.id}`, {
        status: checked ? 'ENABLE' : 'DISABLE',
      });
      message.success(checked ? '已启用该 API 密钥' : '已停用该 API 密钥');
      fetchList();
      onKeysChanged?.();
    } catch (err: any) {
      message.error(err?.message || '切换密钥状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/api-key/${id}`);
      message.success('API 密钥已删除');
      fetchList();
      onKeysChanged?.();
    } catch (err: any) {
      message.error(err?.message || '删除 API 密钥失败');
    }
  };

  const toggleReveal = (id: number) => {
    setVisibleKeys((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const columns: ColumnsType<AiApiKeyRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '密钥名称', dataIndex: 'name', width: 170, ellipsis: true },
    {
      title: '平台',
      dataIndex: 'platform',
      width: 140,
      render: (val: string) => {
        const meta = getPlatformMeta(val);
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'API Key（后端已脱敏）',
      dataIndex: 'apiKey',
      width: 220,
      render: (val: string, record) => {
        const revealed = !!visibleKeys[record.id];
        return (
          <Space size={4}>
            <code style={{ fontSize: 12, color: '#595959' }}>
              {revealed ? val : '••••••••••••'}
            </code>
            <Tooltip title={revealed ? '隐藏密钥' : '显示脱敏片段'}>
              <Button
                type="text"
                size="small"
                icon={revealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                onClick={() => toggleReveal(record.id)}
              />
            </Tooltip>
          </Space>
        );
      },
    },
    {
      title: '自定义 API 地址',
      dataIndex: 'url',
      ellipsis: true,
      render: (val?: string | null) => val || <span style={{ color: '#bfbfbf' }}>默认地址</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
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
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 130,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditing(record);
              setModalOpen(true);
            }}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除该 API 密钥？"
            description="若仍被模型引用将无法删除。"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          placeholder="搜索密钥名称"
          allowClear
          style={{ width: 200 }}
          value={nameFilter}
          onChange={(e) => { setNameFilter(e.target.value); setPage(1); }}
          prefix={<SearchOutlined />}
        />
        <Select
          placeholder="选择平台"
          allowClear
          style={{ width: 170 }}
          value={platformFilter}
          options={AI_PLATFORM_OPTIONS.map((p) => ({ label: p.label, value: p.value }))}
          onChange={(val) => { setPlatformFilter(val); setPage(1); }}
        />
        <Select
          placeholder="状态"
          allowClear
          style={{ width: 110 }}
          value={statusFilter}
          options={STATUS_OPTIONS}
          onChange={(val) => { setStatusFilter(val); setPage(1); }}
        />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => { setEditing(null); setModalOpen(true); }}
        >
          新增 API 密钥
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1080 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />

      <ApiKeyModal
        open={modalOpen}
        editing={editing}
        onCancel={() => setModalOpen(false)}
        onSuccess={() => { setModalOpen(false); fetchList(); onKeysChanged?.(); }}
      />
    </div>
  );
};
