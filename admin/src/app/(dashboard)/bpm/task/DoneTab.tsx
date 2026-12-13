'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BPM_STATUS_MAP } from '../instance/types';
import { BpmTaskItem } from './types';

interface Props {
  active: boolean;
  refreshSignal: number;
  onViewInstance: (instanceId: number) => void;
}

export const DoneTab: React.FC<Props> = ({ active, refreshSignal, onViewInstance }) => {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BpmTaskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const fetchList = useCallback(async (p = page, ps = pageSize) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<{ items: BpmTaskItem[]; total: number }>(
        '/bpm/task/done-page',
        { params: { page: p, pageSize: ps } },
      );
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载已办任务失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    if (active) fetchList(page, pageSize);
  }, [active, refreshSignal, fetchList, page, pageSize]);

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
    { title: '审批节点', dataIndex: 'nodeName', width: 140 },
    {
      title: '处理结果', dataIndex: 'status', width: 100,
      render: (s: number) => {
        const meta = BPM_STATUS_MAP[s] || { text: String(s), color: 'default' };
        return <Tag color={meta.color}>{meta.text}</Tag>;
      },
    },
    { title: '审批意见', dataIndex: 'reason', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '处理时间', dataIndex: 'endTime', width: 165, render: (v?: string | null) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 100, fixed: 'right',
      render: (_, record) => (
        <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onViewInstance(record.processInstanceId)}>
          详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize)}>刷新已办</Button>
      </div>
      <Table<BpmTaskItem>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1120 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
    </div>
  );
};
