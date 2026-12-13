'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Descriptions, Drawer, Popconfirm, Space, Spin, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  AudioMutedOutlined,
  ReloadOutlined,
  SoundOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  formatUserLabel,
  GROUP_ROLE_MAP,
  GROUP_STATUS_MAP,
  ImGroupDetailRecord,
  ImGroupMemberRecord,
  isMemberEffectivelyMuted,
  SimpleUser,
} from './types';
import { InviteMemberModal } from './InviteMemberModal';
import { MuteMemberModal } from './MuteMemberModal';

interface Props {
  open: boolean;
  groupId: number | null;
  currentUserId?: number;
  users: SimpleUser[];
  userMap: Map<number, SimpleUser>;
  onClose: () => void;
  onGroupChanged: () => void;
}

export const GroupDetailDrawer: React.FC<Props> = ({
  open,
  groupId,
  currentUserId,
  users,
  userMap,
  onClose,
  onGroupChanged,
}) => {
  const { message } = App.useApp();
  const [detail, setDetail] = useState<ImGroupDetailRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [muteTarget, setMuteTarget] = useState<ImGroupMemberRecord | null>(null);
  const [muteOpen, setMuteOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const res = await axiosInstance.get<ImGroupDetailRecord>(`/im/group/${groupId}`);
      setDetail(res.data || null);
    } catch (err: any) {
      message.error(err?.message || '加载群组详情失败');
    } finally {
      setLoading(false);
    }
  }, [groupId, message]);

  useEffect(() => {
    if (open && groupId) {
      loadDetail();
    }
  }, [open, groupId, loadDetail]);

  const isManager = useMemo(() => {
    if (!detail || currentUserId === undefined) return false;
    const me = detail.members.find((m) => m.userId === currentUserId);
    return Boolean(me && me.role >= 1);
  }, [detail, currentUserId]);

  const handleUnmute = async (member: ImGroupMemberRecord) => {
    if (!groupId) return;
    try {
      await axiosInstance.put(`/im/group/${groupId}/mute-member`, {
        userId: member.userId,
        muted: false,
      });
      message.success('已解除该成员禁言');
      loadDetail();
    } catch (err: any) {
      message.error(err?.message || '解除禁言失败');
    }
  };

  const columns: ColumnsType<ImGroupMemberRecord> = [
    {
      title: '成员用户',
      dataIndex: 'userId',
      width: 170,
      render: (uid: number) => formatUserLabel(uid, userMap),
    },
    {
      title: '群昵称',
      dataIndex: 'nickname',
      width: 110,
      ellipsis: true,
      render: (val: string | null) => val || '-',
    },
    {
      title: '角色',
      dataIndex: 'role',
      width: 90,
      render: (role: number) => {
        const meta = GROUP_ROLE_MAP[role] || { label: `角色 ${role}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '禁言状态',
      key: 'mute',
      width: 175,
      render: (_, r) =>
        isMemberEffectivelyMuted(r) ? (
          <Tag color="error">
            {r.muteUntil ? `禁言至 ${dayjs(r.muteUntil).format('MM-DD HH:mm')}` : '永久禁言'}
          </Tag>
        ) : (
          <Tag color="success">可发言</Tag>
        ),
    },
    {
      title: '入群时间',
      dataIndex: 'createdAt',
      width: 155,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 105,
      fixed: 'right',
      render: (_, record) => {
        if (!isManager || record.role === 2) {
          return <span style={{ color: '#bfbfbf', fontSize: 12 }}>-</span>;
        }
        if (isMemberEffectivelyMuted(record)) {
          return (
            <Popconfirm title="确认解除该成员禁言？" onConfirm={() => handleUnmute(record)}>
              <Button type="link" size="small" icon={<SoundOutlined />}>解禁</Button>
            </Popconfirm>
          );
        }
        return (
          <Button
            type="link"
            size="small"
            danger
            icon={<AudioMutedOutlined />}
            onClick={() => { setMuteTarget(record); setMuteOpen(true); }}
          >
            禁言
          </Button>
        );
      },
    },
  ];

  const statusMeta = detail ? GROUP_STATUS_MAP[detail.status] : undefined;

  return (
    <Drawer
      title={detail ? `群详情与成员管理 - ${detail.name}` : '群详情与成员管理'}
      open={open}
      onClose={onClose}
      width={860}
      extra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={loadDetail}>刷新</Button>
          <Button type="primary" icon={<UserAddOutlined />} onClick={() => setInviteOpen(true)} disabled={!detail}>
            邀请成员
          </Button>
        </Space>
      }
    >
      <Spin spinning={loading}>
        {detail && (
          <>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="群组 ID">#{detail.id}</Descriptions.Item>
              <Descriptions.Item label="群主">{formatUserLabel(detail.ownerUserId, userMap)}</Descriptions.Item>
              <Descriptions.Item label="成员规模">{detail.members.length} / {detail.maxMembers}</Descriptions.Item>
              <Descriptions.Item label="群状态">
                <Space size={6}>
                  <Tag color={statusMeta?.color || 'default'}>{statusMeta?.label || detail.status}</Tag>
                  <Tag color={detail.mutedAll ? 'warning' : 'default'}>
                    {detail.mutedAll ? '全员禁言中' : '正常发言'}
                  </Tag>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="群公告" span={2}>{detail.notice || '暂无公告'}</Descriptions.Item>
            </Descriptions>
            <Table
              rowKey="id"
              size="small"
              columns={columns}
              dataSource={detail.members}
              scroll={{ x: 760 }}
              pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 位成员` }}
            />
          </>
        )}
      </Spin>

      <InviteMemberModal
        open={inviteOpen}
        groupId={groupId}
        groupName={detail?.name}
        users={users}
        existingMemberIds={detail?.members.map((m) => m.userId) || []}
        onCancel={() => setInviteOpen(false)}
        onSuccess={() => { setInviteOpen(false); loadDetail(); onGroupChanged(); }}
      />
      <MuteMemberModal
        open={muteOpen}
        groupId={groupId}
        member={muteTarget}
        userMap={userMap}
        onCancel={() => setMuteOpen(false)}
        onSuccess={() => { setMuteOpen(false); loadDetail(); }}
      />
    </Drawer>
  );
};
