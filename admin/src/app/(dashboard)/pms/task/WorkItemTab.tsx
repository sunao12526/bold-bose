'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Input, Select, Space, Table, Tag } from 'antd';
import {
  ClockCircleOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  PmsWorkItem,
  SimpleIteration,
  SimpleProject,
  SimpleUser,
  WORK_ITEM_PRIORITY_MAP,
  WORK_ITEM_STATUS_OPTIONS,
  WORK_ITEM_TYPE_MAP,
  WORK_ITEM_TYPE_OPTIONS,
  formatDateStr,
  formatUserLabel,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  projects: SimpleProject[];
  users: SimpleUser[];
  selectedProjectId?: number;
  onSelectProject: (id?: number) => void;
  onOpenCreate: (projectId?: number) => void;
  onOpenDetail: (item: PmsWorkItem) => void;
  onOpenWorkLog: (item: PmsWorkItem) => void;
  onStatusChange: (item: PmsWorkItem, status: number) => Promise<void>;
}

export const WorkItemTab: React.FC<Props> = ({
  active,
  refreshTick,
  projects,
  users,
  selectedProjectId,
  onSelectProject,
  onOpenCreate,
  onOpenDetail,
  onOpenWorkLog,
  onStatusChange,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<PmsWorkItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [iterations, setIterations] = useState<SimpleIteration[]>([]);
  const [iterationId, setIterationId] = useState<number | undefined>(undefined);
  const [typeFilter, setTypeFilter] = useState<number | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);
  const [titleFilter, setTitleFilter] = useState('');

  useEffect(() => {
    setIterationId(undefined);
    if (!selectedProjectId) {
      setIterations([]);
      return;
    }
    axiosInstance
      .get('/pms/iteration/list', { params: { projectId: selectedProjectId } })
      .then((res) => setIterations(Array.isArray(res.data) ? res.data : []))
      .catch(() => setIterations([]));
  }, [selectedProjectId]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (selectedProjectId) params.projectId = selectedProjectId;
      if (iterationId) params.iterationId = iterationId;
      if (typeFilter) params.type = typeFilter;
      if (statusFilter !== undefined) params.status = statusFilter;
      if (titleFilter.trim()) params.title = titleFilter.trim();
      const res = await axiosInstance.get('/pms/work-item/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '查询工作项列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, selectedProjectId, iterationId, typeFilter, statusFilter, titleFilter, message]);

  useEffect(() => {
    if (active) loadList();
  }, [active, refreshTick, loadList]);

  const getProjectName = (pid: number) =>
    projects.find((p) => p.id === pid)?.name || `项目 #${pid}`;

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="按项目筛选"
            style={{ width: 200 }}
            value={selectedProjectId}
            onChange={(v) => {
              onSelectProject(v);
              setPage(1);
            }}
            options={projects.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }))}
          />
          <Select
            allowClear
            placeholder="按迭代筛选"
            style={{ width: 150 }}
            disabled={!selectedProjectId}
            value={iterationId}
            onChange={(v) => {
              setIterationId(v);
              setPage(1);
            }}
            options={iterations.map((it) => ({ value: it.id, label: it.name }))}
          />
          <Select
            allowClear
            placeholder="类型"
            style={{ width: 105 }}
            value={typeFilter}
            options={WORK_ITEM_TYPE_OPTIONS}
            onChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
          />
          <Select
            allowClear
            placeholder="状态"
            style={{ width: 115 }}
            value={statusFilter}
            options={WORK_ITEM_STATUS_OPTIONS}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          />
          <Input.Search
            allowClear
            placeholder="搜索标题"
            style={{ width: 180 }}
            value={titleFilter}
            onChange={(e) => {
              setTitleFilter(e.target.value);
              setPage(1);
            }}
            onSearch={() => {
              setPage(1);
              loadList();
            }}
          />
          <Button icon={<ReloadOutlined />} onClick={loadList}>
            刷新
          </Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => onOpenCreate(selectedProjectId)}>
          新建工作项
        </Button>
      </Space>

      <Table<PmsWorkItem>
        rowKey="id"
        loading={loading}
        dataSource={items}
        scroll={{ x: 1180 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条工作项`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          {
            title: '类型',
            dataIndex: 'type',
            width: 80,
            render: (t: number) => {
              const m = WORK_ITEM_TYPE_MAP[t] || { label: String(t), color: 'default' };
              return <Tag color={m.color}>{m.label}</Tag>;
            },
          },
          {
            title: '标题',
            dataIndex: 'title',
            width: 240,
            render: (title: string, r) => (
              <a onClick={() => onOpenDetail(r)} style={{ fontWeight: 500 }}>
                {title}
              </a>
            ),
          },
          {
            title: '所属项目',
            dataIndex: 'projectId',
            width: 150,
            render: (pid: number) => getProjectName(pid),
          },
          {
            title: '优先级',
            dataIndex: 'priority',
            width: 85,
            render: (p: number) => {
              const m = WORK_ITEM_PRIORITY_MAP[p] || { label: String(p), color: 'default' };
              return <Tag color={m.color}>{m.label}</Tag>;
            },
          },
          {
            title: '指派人',
            dataIndex: 'assigneeUserId',
            width: 140,
            render: (uid: number | null | undefined) => formatUserLabel(uid, users),
          },
          {
            title: '工时 (实际/预估)',
            key: 'hours',
            width: 130,
            render: (_, r) => `${r.actualHours}h / ${r.estimatedHours}h`,
          },
          {
            title: '截止日期',
            dataIndex: 'dueDate',
            width: 110,
            render: (v: string | null) => formatDateStr(v),
          },
          {
            title: '状态流转',
            dataIndex: 'status',
            width: 125,
            render: (status: number, r) => (
              <Select
                size="small"
                value={status}
                style={{ width: 105 }}
                options={WORK_ITEM_STATUS_OPTIONS}
                onChange={(val) => onStatusChange(r, val)}
              />
            ),
          },
          {
            title: '操作',
            key: 'action',
            width: 165,
            fixed: 'right',
            render: (_, r) => (
              <Space size={4}>
                <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onOpenDetail(r)}>
                  详情
                </Button>
                <Button type="link" size="small" icon={<ClockCircleOutlined />} onClick={() => onOpenWorkLog(r)}>
                  记工时
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </div>
  );
};
