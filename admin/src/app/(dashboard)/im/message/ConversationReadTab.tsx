'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  CONVERSATION_TYPE_MAP,
  formatUserLabel,
  ImConversationReadRecord,
  SimpleGroup,
  SimpleUser,
} from './types';
import { MarkReadModal } from './MarkReadModal';

interface Props {
  active: boolean;
  groups: SimpleGroup[];
  userMap: Map<number, SimpleUser>;
}

export const ConversationReadTab: React.FC<Props> = ({ active, groups, userMap }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<ImConversationReadRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ImConversationReadRecord | null>(null);

  const groupMap = useMemo(() => {
    const map = new Map<number, SimpleGroup>();
    groups.forEach((g) => map.set(g.id, g));
    return map;
  }, [groups]);

  const fetchReads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<ImConversationReadRecord[]>('/im/conversation/reads');
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载会话已读游标失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (active) fetchReads();
  }, [active, fetchReads]);

  const columns: ColumnsType<ImConversationReadRecord> = [
    { title: '记录 ID', dataIndex: 'id', width: 85 },
    {
      title: '会话类型',
      dataIndex: 'conversationType',
      width: 110,
      render: (t: number) => {
        const meta = CONVERSATION_TYPE_MAP[t] || { label: `类型 ${t}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '会话目标',
      key: 'target',
      width: 240,
      render: (_, r) => {
        if (r.conversationType === 1) return formatUserLabel(r.targetId, userMap);
        const grp = groupMap.get(r.targetId);
        return grp ? `${grp.name} (#${grp.id})` : `群组 #${r.targetId}`;
      },
    },
    {
      title: '最后已读消息 ID',
      dataIndex: 'lastReadMsgId',
      width: 150,
      render: (id: number) => <Tag color="processing">#{id}</Tag>,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 175,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 110,
      fixed: 'right',
      render: (_, r) => (
        <Button
          type="link"
          size="small"
          icon={<EditOutlined />}
          onClick={() => { setEditing(r); setModalOpen(true); }}
        >
          更新游标
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Button icon={<ReloadOutlined />} onClick={fetchReads}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
          上报已读游标
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 860 }}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条会话游标` }}
      />

      <MarkReadModal
        open={modalOpen}
        editing={editing}
        onCancel={() => setModalOpen(false)}
        onSuccess={() => { setModalOpen(false); fetchReads(); }}
      />
    </div>
  );
};
