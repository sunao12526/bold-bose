'use client';

import React from 'react';
import { Avatar, Button, Popconfirm, Space, Switch, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  LogoutOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { formatUserLabel, ImGroupRecord, SimpleUser } from './types';

interface Props {
  groups: ImGroupRecord[];
  loading: boolean;
  currentUserId?: number;
  userMap: Map<number, SimpleUser>;
  onToggleMutedAll: (record: ImGroupRecord, checked: boolean) => void;
  onViewMembers: (groupId: number) => void;
  onEdit: (record: ImGroupRecord) => void;
  onQuit: (groupId: number) => void;
  onDismiss: (groupId: number) => void;
}

export const GroupTable: React.FC<Props> = ({
  groups,
  loading,
  currentUserId,
  userMap,
  onToggleMutedAll,
  onViewMembers,
  onEdit,
  onQuit,
  onDismiss,
}) => {
  const columns: ColumnsType<ImGroupRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '群组名称',
      dataIndex: 'name',
      width: 210,
      render: (name: string, r) => (
        <Space>
          <Avatar size="small" src={r.avatar || undefined} icon={<TeamOutlined />} />
          <span style={{ fontWeight: 500 }}>{name}</span>
        </Space>
      ),
    },
    {
      title: '群主',
      dataIndex: 'ownerUserId',
      width: 185,
      render: (uid: number) => (
        <Space size={6}>
          <span>{formatUserLabel(uid, userMap)}</span>
          {currentUserId !== undefined && uid === currentUserId && <Tag color="gold">我</Tag>}
        </Space>
      ),
    },
    {
      title: '群公告',
      dataIndex: 'notice',
      ellipsis: true,
      render: (val: string | null) =>
        val ? (
          <Tooltip title={val}>
            <span>{val}</span>
          </Tooltip>
        ) : (
          <span style={{ color: '#bfbfbf' }}>暂无公告</span>
        ),
    },
    {
      title: '人数上限',
      dataIndex: 'maxMembers',
      width: 95,
      render: (val: number) => `${val} 人`,
    },
    {
      title: '全员禁言',
      dataIndex: 'mutedAll',
      width: 100,
      render: (val: boolean, record) => (
        <Switch
          size="small"
          checked={val}
          checkedChildren="禁言"
          unCheckedChildren="正常"
          onChange={(c) => onToggleMutedAll(record, c)}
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
      width: 240,
      fixed: 'right',
      render: (_, record) => {
        const isOwner = currentUserId !== undefined && record.ownerUserId === currentUserId;
        return (
          <Space size={4}>
            <Button
              type="link"
              size="small"
              icon={<UsergroupAddOutlined />}
              onClick={() => onViewMembers(record.id)}
            >
              成员
            </Button>
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => onEdit(record)}
            >
              编辑
            </Button>
            {isOwner ? (
              <Popconfirm
                title="确认解散该群聊？解散后无法恢复。"
                onConfirm={() => onDismiss(record.id)}
              >
                <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                  解散
                </Button>
              </Popconfirm>
            ) : (
              <Popconfirm
                title="确认退出该群聊？"
                onConfirm={() => onQuit(record.id)}
              >
                <Button type="link" size="small" danger icon={<LogoutOutlined />}>
                  退群
                </Button>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Table
      rowKey="id"
      loading={loading}
      columns={columns}
      dataSource={groups}
      scroll={{ x: 1120 }}
      pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 个群组` }}
    />
  );
};
