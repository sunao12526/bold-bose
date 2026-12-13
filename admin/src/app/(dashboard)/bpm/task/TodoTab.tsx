'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckOutlined, CloseOutlined, EyeOutlined, ReloadOutlined, SwapOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BPM_STATUS_MAP } from '../instance/types';
import { BpmTaskItem, TaskAuditAction } from './types';
import { TaskAuditModal, TaskTransferModal } from './TaskActionModals';

interface Props {
  active: boolean;
  onViewInstance: (instanceId: number) => void;
  onActionDone?: () => void;
}

export const TodoTab: React.FC<Props> = ({ active, onViewInstance, onActionDone }) => {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BpmTaskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [auditTask, setAuditTask] = useState<BpmTaskItem | null>(null);
  const [auditAction, setAuditAction] = useState<TaskAuditAction | null>(null);
  const [transferTask, setTransferTask] = useState<BpmTaskItem | null>(null);

  const fetchList = useCallback(async (p = page, ps = pageSize) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<{ items: BpmTaskItem[]; total: number }>(
        '/bpm/task/todo-page',
        { params: { page: p, pageSize: ps } },
      );
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载待办任务失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    if (active) fetchList(page, pageSize);
  }, [active, fetchList, page, pageSize]);

  const handleRefreshAfterAction = () => {
    fetchList(page, pageSize);
    onActionDone?.();
  };

  const columns: ColumnsType<BpmTaskItem> = [
    { title: '任务编号', dataIndex: 'id', width: 90 },
    {
      title: '流程实例', key: 'instanceName', width: 220, ellipsis: true,
      render: (_, r) => r.processInstance?.name || `实例 #${r.processInstanceId}`,
    },
    {
      title: '流程标识', key: 'modelKey', width: 130,
      render: (_, r) => (r.processInstance?.modelKey ? <Tag color="blue">{r.processInstance.modelKey}</Tag> : '-'),
    },
    { title: '当前审批节点', dataIndex: 'nodeName', width: 150 },
    {
      title: '发起人', key: 'startUserId', width: 100,
      render: (_, r) => (r.processInstance?.startUserId ? `用户 #${r.processInstance.startUserId}` : '-'),
    },
    {
      title: '状态', dataIndex: 'status', width: 95,
      render: (s: number) => {
        const meta = BPM_STATUS_MAP[s] || { text: String(s), color: 'default' };
        return <Tag color={meta.color}>{meta.text}</Tag>;
      },
    },
    { title: '到达时间', dataIndex: 'createdAt', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 270, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<CheckOutlined />} onClick={() => { setAuditTask(record); setAuditAction('approve'); }}>
            通过
          </Button>
          <Button type="link" size="small" danger icon={<CloseOutlined />} onClick={() => { setAuditTask(record); setAuditAction('reject'); }}>
            驳回
          </Button>
          <Button type="link" size="small" icon={<SwapOutlined />} onClick={() => setTransferTask(record)}>
            转办
          </Button>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onViewInstance(record.processInstanceId)}>
            详情
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize)}>刷新待办</Button>
      </div>
      <Table<BpmTaskItem>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1180 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <TaskAuditModal
        task={auditTask}
        action={auditAction}
        onClose={() => { setAuditTask(null); setAuditAction(null); }}
        onSuccess={handleRefreshAfterAction}
      />
      <TaskTransferModal
        task={transferTask}
        onClose={() => setTransferTask(null)}
        onSuccess={handleRefreshAfterAction}
      />
    </div>
  );
};
