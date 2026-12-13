'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Empty, Popconfirm, Select, Space, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, ReloadOutlined, RollbackOutlined, SendOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  formatUserLabel,
  ImPrivateMessageRecord,
  MSG_TYPE_MAP,
  SimpleFriend,
  SimpleUser,
} from './types';
import { SendMessageModal } from './SendMessageModal';

interface Props {
  active: boolean;
  currentUserId?: number;
  friends: SimpleFriend[];
  users: SimpleUser[];
  userMap: Map<number, SimpleUser>;
  onStatsChanged: () => void;
}

export const PrivateMessageTab: React.FC<Props> = ({
  active,
  currentUserId,
  friends,
  users,
  userMap,
  onStatsChanged,
}) => {
  const { message } = App.useApp();
  const [peerUserId, setPeerUserId] = useState<number | undefined>();
  const [searchText, setSearchText] = useState('');
  const [items, setItems] = useState<ImPrivateMessageRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);

  const peerOptions = useMemo(() => {
    const seen = new Set<number>();
    const opts: { value: number; label: string }[] = [];
    friends.forEach((f) => {
      if (f.friendUserId === currentUserId || seen.has(f.friendUserId)) return;
      seen.add(f.friendUserId);
      const base = formatUserLabel(f.friendUserId, userMap);
      opts.push({
        value: f.friendUserId,
        label: f.remark ? `[好友] ${f.remark} · ${base}` : `[好友] ${base}`,
      });
    });
    users.forEach((u) => {
      if (u.id === currentUserId || seen.has(u.id)) return;
      seen.add(u.id);
      opts.push({ value: u.id, label: `${u.nickname || u.username} (${u.username} #${u.id})` });
    });
    const trimmed = searchText.trim();
    if (/^[1-9]\d*$/.test(trimmed)) {
      const id = Number(trimmed);
      if (id !== currentUserId && !seen.has(id)) {
        opts.unshift({ value: id, label: `直接查询用户 ID: #${id}` });
      }
    }
    return opts;
  }, [friends, users, userMap, currentUserId, searchText]);

  const fetchList = useCallback(async () => {
    if (!peerUserId) {
      setItems([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.get<{ items: ImPrivateMessageRecord[]; total: number }>(
        '/im/message/private/page',
        { params: { peerUserId, page, pageSize } },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '查询单聊消息失败');
    } finally {
      setLoading(false);
    }
  }, [peerUserId, page, pageSize, message]);

  useEffect(() => {
    if (active && peerUserId) fetchList();
  }, [active, peerUserId, fetchList]);

  const handleRecall = async (id: number) => {
    try {
      await axiosInstance.put(`/im/message/private/${id}/recall`);
      message.success('单聊消息已撤回');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '撤回单聊消息失败');
    }
  };

  const handleMarkRead = async (msgId: number) => {
    if (!peerUserId) return;
    try {
      await axiosInstance.put('/im/conversation/read', {
        conversationType: 1,
        targetId: peerUserId,
        lastReadMsgId: msgId,
      });
      message.success(`已将单聊已读游标更新至消息 #${msgId}`);
    } catch (err: any) {
      message.error(err?.message || '更新已读游标失败');
    }
  };

  const columns: ColumnsType<ImPrivateMessageRecord> = [
    { title: '消息 ID', dataIndex: 'id', width: 85 },
    {
      title: '方向',
      key: 'dir',
      width: 90,
      render: (_, r) =>
        currentUserId !== undefined && r.fromUserId === currentUserId ? (
          <Tag color="blue">我发出</Tag>
        ) : (
          <Tag color="green">对方发来</Tag>
        ),
    },
    {
      title: '发送方',
      dataIndex: 'fromUserId',
      width: 155,
      render: (uid: number) => formatUserLabel(uid, userMap),
    },
    {
      title: '接收方',
      dataIndex: 'toUserId',
      width: 155,
      render: (uid: number) => formatUserLabel(uid, userMap),
    },
    {
      title: '类型',
      dataIndex: 'msgType',
      width: 80,
      render: (t: number) => {
        const meta = MSG_TYPE_MAP[t] || { label: `类型 ${t}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '消息内容',
      dataIndex: 'content',
      ellipsis: true,
      render: (val: string, r) =>
        r.recalled ? (
          <Space size={6}>
            <Tag color="default">已撤回</Tag>
            <span style={{ color: '#8c8c8c', fontStyle: 'italic' }}>{val}</span>
          </Space>
        ) : (
          <Tooltip title={val}><span>{val}</span></Tooltip>
        ),
    },
    {
      title: '发送时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 165,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          {currentUserId !== undefined && r.fromUserId === currentUserId && !r.recalled && (
            <Popconfirm title="确认撤回该条单聊消息？" onConfirm={() => handleRecall(r.id)}>
              <Button type="link" size="small" danger icon={<RollbackOutlined />}>撤回</Button>
            </Popconfirm>
          )}
          <Button type="link" size="small" icon={<CheckCircleOutlined />} onClick={() => handleMarkRead(r.id)}>
            标已读
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          showSearch
          allowClear
          style={{ width: 290 }}
          placeholder="选择对端好友/用户，或直接输入用户 ID"
          value={peerUserId}
          options={peerOptions}
          onSearch={setSearchText}
          onChange={(v) => { setPeerUserId(v); setPage(1); }}
          filterOption={(input, opt) =>
            String(opt?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
        />
        <Button icon={<ReloadOutlined />} onClick={fetchList} disabled={!peerUserId}>刷新</Button>
        <Button type="primary" icon={<SendOutlined />} disabled={!peerUserId} onClick={() => setSendOpen(true)}>
          发送单聊消息
        </Button>
      </Space>

      {peerUserId ? (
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
            showTotal: (t) => `共 ${t} 条单聊消息`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      ) : (
        <Empty description="请先选择对端用户或输入用户 ID 以查询单聊历史消息" style={{ padding: '40px 0' }} />
      )}

      <SendMessageModal
        open={sendOpen}
        mode="private"
        targetId={peerUserId ?? null}
        targetLabel={peerUserId ? formatUserLabel(peerUserId, userMap) : undefined}
        onCancel={() => setSendOpen(false)}
        onSuccess={() => { setSendOpen(false); setPage(1); fetchList(); onStatsChanged(); }}
      />
    </div>
  );
};
