'use client';

import React, { useMemo, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Switch, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { formatUserLabel, ImFriendRecord, SimpleUser } from './types';
import { FriendEditModal } from './FriendEditModal';

interface Props {
  friends: ImFriendRecord[];
  loading: boolean;
  userMap: Map<number, SimpleUser>;
  onReload: () => void;
  onOpenRequestModal: () => void;
}

type FlagFilter = 'all' | 'pinned' | 'muted' | 'blocked';

export const FriendListTab: React.FC<Props> = ({
  friends,
  loading,
  userMap,
  onReload,
  onOpenRequestModal,
}) => {
  const { message } = App.useApp();
  const [keyword, setKeyword] = useState('');
  const [flagFilter, setFlagFilter] = useState<FlagFilter>('all');
  const [editing, setEditing] = useState<ImFriendRecord | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const filteredFriends = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return friends.filter((item) => {
      if (flagFilter === 'pinned' && !item.pinned) return false;
      if (flagFilter === 'muted' && !item.muted) return false;
      if (flagFilter === 'blocked' && !item.blocked) return false;
      if (!kw) return true;
      const userLabel = formatUserLabel(item.friendUserId, userMap).toLowerCase();
      return (
        userLabel.includes(kw) ||
        String(item.friendUserId).includes(kw) ||
        (item.remark || '').toLowerCase().includes(kw)
      );
    });
  }, [friends, keyword, flagFilter, userMap]);

  const handleToggle = async (
    record: ImFriendRecord,
    field: 'pinned' | 'muted' | 'blocked',
    checked: boolean,
  ) => {
    try {
      await axiosInstance.put('/im/friend/update', {
        friendUserId: record.friendUserId,
        [field]: checked,
      });
      message.success('好友状态已更新');
      onReload();
    } catch (err: any) {
      message.error(err?.message || '更新好友状态失败');
    }
  };

  const handleRemove = async (friendUserId: number) => {
    try {
      await axiosInstance.delete(`/im/friend/${friendUserId}`);
      message.success('已双向解除好友关系');
      onReload();
    } catch (err: any) {
      message.error(err?.message || '解除好友关系失败');
    }
  };

  const columns: ColumnsType<ImFriendRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '好友用户',
      dataIndex: 'friendUserId',
      width: 200,
      render: (uid: number, r) => (
        <Space size={6}>
          <span>{formatUserLabel(uid, userMap)}</span>
          {r.blocked && <Tag color="error">已拉黑</Tag>}
        </Space>
      ),
    },
    {
      title: '好友备注',
      dataIndex: 'remark',
      width: 160,
      ellipsis: true,
      render: (val: string | null) => val || <span style={{ color: '#bfbfbf' }}>未设置</span>,
    },
    {
      title: '置顶',
      dataIndex: 'pinned',
      width: 85,
      render: (val: boolean, record) => (
        <Switch size="small" checked={val} onChange={(c) => handleToggle(record, 'pinned', c)} />
      ),
    },
    {
      title: '免打扰',
      dataIndex: 'muted',
      width: 85,
      render: (val: boolean, record) => (
        <Switch size="small" checked={val} onChange={(c) => handleToggle(record, 'muted', c)} />
      ),
    },
    {
      title: '拉黑状态',
      dataIndex: 'blocked',
      width: 95,
      render: (val: boolean, record) => (
        <Switch
          size="small"
          checked={val}
          checkedChildren="拉黑"
          unCheckedChildren="正常"
          onChange={(c) => handleToggle(record, 'blocked', c)}
        />
      ),
    },
    {
      title: '成为好友时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => { setEditing(record); setEditOpen(true); }}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认双向解除与该用户的好友关系？"
            onConfirm={() => handleRemove(record.friendUserId)}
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
          placeholder="搜索好友姓名/ID/备注"
          allowClear
          style={{ width: 220 }}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          prefix={<SearchOutlined />}
        />
        <Select<FlagFilter>
          style={{ width: 140 }}
          value={flagFilter}
          onChange={setFlagFilter}
          options={[
            { label: '全部好友', value: 'all' },
            { label: '仅看置顶', value: 'pinned' },
            { label: '仅看免打扰', value: 'muted' },
            { label: '仅看已拉黑', value: 'blocked' },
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
        dataSource={filteredFriends}
        scroll={{ x: 980 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 位好友` }}
      />

      <FriendEditModal
        open={editOpen}
        editing={editing}
        userMap={userMap}
        onCancel={() => setEditOpen(false)}
        onSuccess={() => { setEditOpen(false); onReload(); }}
      />
    </div>
  );
};
