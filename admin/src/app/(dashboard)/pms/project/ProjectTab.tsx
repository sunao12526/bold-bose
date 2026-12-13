'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Input, Progress, Select, Space, Table, Tooltip } from 'antd';
import {
  BarChartOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  ScheduleOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  PROJECT_STATUS_MAP,
  PROJECT_STATUS_OPTIONS,
  PmsProject,
  SimpleUser,
  formatDateStr,
  formatUserLabel,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  users: SimpleUser[];
  onCreate: () => void;
  onEdit: (project: PmsProject) => void;
  onManageMembers: (project: PmsProject) => void;
  onViewIterations: (project: PmsProject) => void;
  onViewOverview: (project: PmsProject) => void;
  onDataChanged: () => void;
}

export const ProjectTab: React.FC<Props> = ({
  active,
  refreshTick,
  users,
  onCreate,
  onEdit,
  onManageMembers,
  onViewIterations,
  onViewOverview,
  onDataChanged,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<PmsProject[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (keyword.trim()) params.name = keyword.trim();
      if (statusFilter !== undefined) params.status = statusFilter;
      const res = await axiosInstance.get('/pms/project/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '查询项目列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword, statusFilter, message]);

  useEffect(() => {
    if (active) loadList();
  }, [active, refreshTick, loadList]);

  const handleStatusChange = async (record: PmsProject, nextStatus: number) => {
    try {
      await axiosInstance.put(`/pms/project/${record.id}`, { status: nextStatus });
      const label = PROJECT_STATUS_MAP[nextStatus]?.label || String(nextStatus);
      message.success(`项目「${record.name}」已变更为${label}`);
      loadList();
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '更新项目状态失败');
    }
  };

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="按项目名称搜索"
            style={{ width: 220 }}
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            onSearch={() => {
              setPage(1);
              loadList();
            }}
          />
          <Select
            allowClear
            placeholder="项目状态"
            style={{ width: 140 }}
            value={statusFilter}
            options={PROJECT_STATUS_OPTIONS}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          />
          <Button icon={<ReloadOutlined />} onClick={loadList}>
            刷新
          </Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={onCreate}>
          新建项目
        </Button>
      </Space>

      <Table<PmsProject>
        rowKey="id"
        loading={loading}
        dataSource={items}
        scroll={{ x: 1080 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 个项目`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        columns={[
          { title: '项目编码', dataIndex: 'code', width: 140 },
          {
            title: '项目名称',
            dataIndex: 'name',
            width: 190,
            render: (name: string, r) => (
              <Tooltip title={r.description || '暂无项目描述'}>
                <span style={{ fontWeight: 500 }}>{name}</span>
              </Tooltip>
            ),
          },
          {
            title: '负责人',
            dataIndex: 'ownerUserId',
            width: 150,
            render: (uid: number) => formatUserLabel(uid, users),
          },
          {
            title: '整体进度',
            dataIndex: 'progress',
            width: 150,
            render: (val: number) => (
              <Progress percent={val ?? 0} size="small" status={val >= 100 ? 'success' : 'active'} />
            ),
          },
          {
            title: '周期',
            key: 'period',
            width: 190,
            render: (_, r) => `${formatDateStr(r.startDate)} ~ ${formatDateStr(r.endDate)}`,
          },
          {
            title: '状态流转',
            dataIndex: 'status',
            width: 130,
            render: (status: number, r) => (
              <Select
                size="small"
                value={status}
                style={{ width: 105 }}
                options={PROJECT_STATUS_OPTIONS}
                onChange={(val) => handleStatusChange(r, val)}
              />
            ),
          },
          {
            title: '操作',
            key: 'action',
            width: 240,
            fixed: 'right',
            render: (_, r) => (
              <Space size={4} wrap>
                <Button type="link" size="small" icon={<EditOutlined />} onClick={() => onEdit(r)}>
                  编辑
                </Button>
                <Button type="link" size="small" icon={<TeamOutlined />} onClick={() => onManageMembers(r)}>
                  成员
                </Button>
                <Button type="link" size="small" icon={<ScheduleOutlined />} onClick={() => onViewIterations(r)}>
                  迭代
                </Button>
                <Button type="link" size="small" icon={<BarChartOutlined />} onClick={() => onViewOverview(r)}>
                  概览
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </div>
  );
};
