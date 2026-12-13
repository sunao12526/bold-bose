'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Empty, Popconfirm, Select, Space, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, ReloadOutlined, RollbackOutlined, SendOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  formatUserLabel,
  ImGroupMessageRecord,
  MSG_TYPE_MAP,
  SimpleGroup,
  SimpleUser,
} from './types';
import { SendMessageModal } from './SendMessageModal';

interface Props {
  active: boolean;
  currentUserId?: number;
  groups: SimpleGroup[];
  userMap: Map<number, SimpleUser>;
  onStatsChanged: () => void;
}

export const GroupMessageTab: React.FC<Props> = ({
  active,
  currentUserId,
  groups,
  userMap,
  onStatsChanged,
}) => {
  const { message } = App.useApp();
  const [groupId, setGroupId] = useState<number | undefined>();
  const [items, setItems] = useState<ImGroupMessageRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);

  useEffect(() => {
    if (!groupId && groups.length > 0) {
      setGroupId(groups[0].id);
    }
  }, [groupId, groups]);

  const fetchList = useCallback(async () => {
    if (!groupId) {
      setItems([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.get<{ items: ImGroupMessageRecord[]; total: number }>(
        '/im/message/group/page',
        { params: { groupId, page, pageSize } },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '查询群聊消息失败');
    } finally {
      setLoading(false);
    }
  }, [groupId, page, pageSize, message]);

  useEffect(() => {
    if (active && groupId) fetchList();
  }, [active, groupId, fetchList]);

  const handleRecall = async (id: number) => {
    try {
      await axiosInstance.put(`/im/message/group/${id}/recall`);
      message.success('群聊消息已撤回');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '撤回群聊消息失败');
    }
  };

  const handleMarkRead = async (msgId: number) => {
    if (!groupId) return;
    try {
      await axiosInstance.put('/im/conversation/read', {
        conversationType: 2,
        targetId: groupId,
        lastReadMsgId: msgId,
      });
      message.success(`已将群聊已读游标更新至消息 #${msgId}`);
    } catch (err: any) {
      message.error(err?.message || '更新已读游标失败');
    }
  };

  const selectedGroup = groups.find((g) => g.id === groupId);

  const columns: ColumnsType<ImGroupMessageRecord> = [
    { title: '消息 ID', dataIndex: 'id', width: 85 },
    {
      title: '发送人',
      dataIndex: 'fromUserId',
      width: 185,
      render: (uid: number) => (
        <Space size={6}>
          <span>{formatUserLabel(uid, userMap)}</span>
          {currentUserId !== undefined && uid === currentUserId && <Tag color="blue">我</Tag>}
        </Space>
      ),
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
            <Popconfirm title="确认撤回该条群聊消息？" onConfirm={() => handleRecall(r.id)}>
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
          style={{ width: 280 }}
          placeholder="选择已加入的群聊"
          value={groupId}
          options={groups.map((g) => ({ value: g.id, label: `${g.name} (#${g.id})` }))}
          onChange={(v) => { setGroupId(v); setPage(1); }}
          filterOption={(input, opt) =>
            String(opt?.label ?? '').toLowerCase().includes(input.toLowerCase())
          }
        />
        <Button icon={<ReloadOutlined />} onClick={fetchList} disabled={!groupId}>刷新</Button>
        <Button type="primary" icon={<SendOutlined />} disabled={!groupId} onClick={() => setSendOpen(true)}>
          发送群聊消息
        </Button>
      </Space>

      {groupId ? (
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={items}
          scroll={{ x: 960 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条群聊消息`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      ) : (
        <Empty description="请先加入或创建一个群聊后再查看群聊消息" style={{ padding: '40px 0' }} />
      )}

      <SendMessageModal
        open={sendOpen}
        mode="group"
        targetId={groupId ?? null}
        targetLabel={selectedGroup ? `${selectedGroup.name} (#${selectedGroup.id})` : undefined}
        onCancel={() => setSendOpen(false)}
        onSuccess={() => { setSendOpen(false); setPage(1); fetchList(); onStatsChanged(); }}
      />
    </div>
  );
};
