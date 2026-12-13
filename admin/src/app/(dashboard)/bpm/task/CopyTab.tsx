'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BpmCopyItem } from './types';

interface Props {
  active: boolean;
  onViewInstance: (instanceId: number) => void;
}

export const CopyTab: React.FC<Props> = ({ active, onViewInstance }) => {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BpmCopyItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const fetchList = useCallback(async (p = page, ps = pageSize) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<{ items: BpmCopyItem[]; total: number }>(
        '/bpm/task/copy/page',
        { params: { page: p, pageSize: ps } },
      );
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载抄送列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    if (active) fetchList(page, pageSize);
  }, [active, fetchList, page, pageSize]);

  const handleMarkRead = async (id: number) => {
    try {
      await axiosInstance.put(`/bpm/task/copy/${id}/read`);
      message.success('已标记为已读');
      fetchList(page, pageSize);
    } catch (err: any) {
      message.error(err?.message || '标记已读失败');
    }
  };

  const columns: ColumnsType<BpmCopyItem> = [
    { title: '编号', dataIndex: 'id', width: 80 },
    { title: '流程实例名称', dataIndex: 'processInstanceName', width: 240, ellipsis: true },
    { title: '抄送节点', dataIndex: 'nodeName', width: 150, render: (v?: string | null, r?: BpmCopyItem) => v || r?.nodeKey || '-' },
    { title: '发起人', dataIndex: 'startUserId', width: 100, render: (id: number) => `用户 #${id}` },
    {
      title: '阅读状态', dataIndex: 'read', width: 100,
      render: (read: boolean) => <Tag color={read ? 'default' : 'blue'}>{read ? '已读' : '未读'}</Tag>,
    },
    { title: '抄送时间', dataIndex: 'createdAt', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 190, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onViewInstance(record.processInstanceId)}>
            查看流程
          </Button>
          {!record.read && (
            <Button type="link" size="small" icon={<CheckCircleOutlined />} onClick={() => handleMarkRead(record.id)}>
              标为已读
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize)}>刷新抄送</Button>
      </div>
      <Table<BpmCopyItem>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1020 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
    </div>
  );
};
