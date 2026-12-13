'use client';

import React, { useMemo, useState } from 'react';
import { App, Button, Popconfirm, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckOutlined,
  CloseOutlined,
  ReloadOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  formatUserLabel,
  FRIEND_REQUEST_STATUS_MAP,
  ImFriendRequestRecord,
  SimpleUser,
} from './types';

interface Props {
  requests: ImFriendRequestRecord[];
  loading: boolean;
  currentUserId?: number;
  userMap: Map<number, SimpleUser>;
  onReload: () => void;
  onOpenRequestModal: () => void;
}

type DirectionFilter = 'all' | 'received' | 'sent';

export const FriendRequestTab: React.FC<Props> = ({
  requests,
  loading,
  currentUserId,
  userMap,
  onReload,
  onOpenRequestModal,
}) => {
  const { message } = App.useApp();
  const [direction, setDirection] = useState<DirectionFilter>('all');
  const [statusFilter, setStatusFilter] = useState<number | undefined>();

  const filteredRequests = useMemo(() => {
    return requests.filter((item) => {
      if (direction === 'received' && item.toUserId !== currentUserId) return false;
      if (direction === 'sent' && item.fromUserId !== currentUserId) return false;
      if (statusFilter !== undefined && item.status !== statusFilter) return false;
      return true;
    });
  }, [requests, direction, statusFilter, currentUserId]);

  const handleRequest = async (id: number, approved: boolean) => {
    try {
      await axiosInstance.put(`/im/friend-request/${id}/handle`, { approved });
      message.success(approved ? '已同意好友申请并建立双向好友关系' : '已拒绝该好友申请');
      onReload();
    } catch (err: any) {
      message.error(err?.message || '处理好友申请失败');
    }
  };

  const columns: ColumnsType<ImFriendRequestRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '方向',
      key: 'direction',
      width: 105,
      render: (_, r) =>
        r.toUserId === currentUserId ? (
          <Tag color="blue">收到的申请</Tag>
        ) : (
          <Tag>我发出的</Tag>
        ),
    },
    {
      title: '申请人',
      dataIndex: 'fromUserId',
      width: 170,
      render: (uid: number) => formatUserLabel(uid, userMap),
    },
    {
      title: '接收人',
      dataIndex: 'toUserId',
      width: 170,
      render: (uid: number) => formatUserLabel(uid, userMap),
    },
    {
      title: '验证附言',
      dataIndex: 'message',
      ellipsis: true,
      render: (val: string | null) => val || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 95,
      render: (status: number) => {
        const meta = FRIEND_REQUEST_STATUS_MAP[status] || { label: `状态 ${status}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '处理时间',
      dataIndex: 'handleTime',
      width: 165,
      render: (val: string | null) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, record) => {
        const canHandle = record.status === 0 && currentUserId !== undefined && record.toUserId === currentUserId;
        if (canHandle) {
          return (
            <Space size={4}>
              <Popconfirm title="确认同意该好友申请？" onConfirm={() => handleRequest(record.id, true)}>
                <Button type="link" size="small" icon={<CheckOutlined />}>同意</Button>
              </Popconfirm>
              <Popconfirm title="确认拒绝该好友申请？" onConfirm={() => handleRequest(record.id, false)}>
                <Button type="link" size="small" danger icon={<CloseOutlined />}>拒绝</Button>
              </Popconfirm>
            </Space>
          );
        }
        return (
          <span style={{ color: '#bfbfbf', fontSize: 12 }}>
            {record.status === 0 ? '等待对方处理' : '已处理'}
          </span>
        );
      },
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select<DirectionFilter>
          style={{ width: 140 }}
          value={direction}
          onChange={setDirection}
          options={[
            { label: '全部申请', value: 'all' },
            { label: '我收到的', value: 'received' },
            { label: '我发出的', value: 'sent' },
          ]}
        />
        <Select
          allowClear
          placeholder="处理状态"
          style={{ width: 130 }}
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: '待处理', value: 0 },
            { label: '已同意', value: 1 },
            { label: '已拒绝', value: 2 },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={onReload}>刷新</Button>
        <Button type="primary" icon={<UserAddOutlined />} onClick={onOpenRequestModal}>
          发起好友申请
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={filteredRequests}
        scroll={{ x: 1120 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条记录` }}
      />
    </div>
  );
};
