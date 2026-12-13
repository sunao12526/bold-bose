'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Statistic, Tabs } from 'antd';
import {
  CommentOutlined,
  EyeOutlined,
  MessageOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useGetIdentity } from '@refinedev/core';
import { axiosInstance } from '@/lib/axios';
import {
  ImStatisticsSummary,
  SimpleFriend,
  SimpleGroup,
  SimpleUser,
} from './types';
import { PrivateMessageTab } from './PrivateMessageTab';
import { GroupMessageTab } from './GroupMessageTab';
import { ConversationReadTab } from './ConversationReadTab';
import { SensitiveWordTab } from './SensitiveWordTab';

type TabKey = 'private' | 'group' | 'reads' | 'sensitive';

export default function ImMessagePage() {
  const { data: identity } = useGetIdentity<{ id: number; username: string; nickname?: string }>();
  const [activeTab, setActiveTab] = useState<TabKey>('private');
  const [summary, setSummary] = useState<ImStatisticsSummary | null>(null);
  const [friends, setFriends] = useState<SimpleFriend[]>([]);
  const [groups, setGroups] = useState<SimpleGroup[]>([]);
  const [users, setUsers] = useState<SimpleUser[]>([]);

  const userMap = useMemo(() => {
    const map = new Map<number, SimpleUser>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const loadSummary = useCallback(async () => {
    try {
      const res = await axiosInstance.get<ImStatisticsSummary>('/im/statistics/summary');
      if (res.data) setSummary(res.data);
    } catch {
      // 无统计权限时隐藏或保持占位
    }
  }, []);

  const loadRefs = useCallback(async () => {
    const [friendRes, groupRes, userRes] = await Promise.allSettled([
      axiosInstance.get<SimpleFriend[]>('/im/friend/my-list'),
      axiosInstance.get<SimpleGroup[]>('/im/group/my-list'),
      axiosInstance.get<{ items: SimpleUser[] }>('/system/user', {
        params: { page: 1, pageSize: 100 },
      }),
    ]);
    if (friendRes.status === 'fulfilled' && Array.isArray(friendRes.value.data)) {
      setFriends(friendRes.value.data);
    }
    if (groupRes.status === 'fulfilled' && Array.isArray(groupRes.value.data)) {
      setGroups(groupRes.value.data);
    }
    if (userRes.status === 'fulfilled' && Array.isArray(userRes.value.data?.items)) {
      setUsers(userRes.value.data.items);
    }
  }, []);

  useEffect(() => {
    loadSummary();
    loadRefs();
  }, [loadSummary, loadRefs]);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <MessageOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          消息记录与敏感词管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          查询单聊/群聊历史消息、执行消息发送与撤回、维护会话已读游标及管理 IM 敏感词过滤词库。
        </p>
      </div>

      {summary && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col xs={12} sm={6}>
            <Card variant="borderless" style={{ borderRadius: 8 }}>
              <Statistic title="活跃群组数" value={summary.groupCount} prefix={<TeamOutlined />} />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card variant="borderless" style={{ borderRadius: 8 }}>
              <Statistic title="单聊消息总数" value={summary.privateMsgCount} prefix={<CommentOutlined />} />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card variant="borderless" style={{ borderRadius: 8 }}>
              <Statistic title="群聊消息总数" value={summary.groupMsgCount} prefix={<MessageOutlined />} />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card variant="borderless" style={{ borderRadius: 8 }}>
              <Statistic
                title="敏感词总数"
                value={summary.sensitiveWordCount}
                prefix={<SafetyCertificateOutlined />}
              />
            </Card>
          </Col>
        </Row>
      )}

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          items={[
            {
              key: 'private',
              label: <span><CommentOutlined /> 单聊消息记录</span>,
              children: (
                <PrivateMessageTab
                  active={activeTab === 'private'}
                  currentUserId={identity?.id}
                  friends={friends}
                  users={users}
                  userMap={userMap}
                  onStatsChanged={loadSummary}
                />
              ),
            },
            {
              key: 'group',
              label: <span><TeamOutlined /> 群聊消息记录</span>,
              children: (
                <GroupMessageTab
                  active={activeTab === 'group'}
                  currentUserId={identity?.id}
                  groups={groups}
                  userMap={userMap}
                  onStatsChanged={loadSummary}
                />
              ),
            },
            {
              key: 'reads',
              label: <span><EyeOutlined /> 会话已读游标</span>,
              children: (
                <ConversationReadTab
                  active={activeTab === 'reads'}
                  groups={groups}
                  userMap={userMap}
                />
              ),
            },
            {
              key: 'sensitive',
              label: <span><SafetyCertificateOutlined /> 敏感词库与检测</span>,
              children: (
                <SensitiveWordTab
                  active={activeTab === 'sensitive'}
                  onStatsChanged={loadSummary}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
