'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Badge, Card, Col, Row, Statistic, Tabs } from 'antd';
import {
  BellOutlined,
  StopOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { useGetIdentity } from '@refinedev/core';
import { axiosInstance } from '@/lib/axios';
import { ImFriendRecord, ImFriendRequestRecord, SimpleUser } from './types';
import { FriendListTab } from './FriendListTab';
import { FriendRequestTab } from './FriendRequestTab';
import { FriendRequestModal } from './FriendRequestModal';

type TabKey = 'friends' | 'requests';

export default function ImFriendPage() {
  const { message } = App.useApp();
  const { data: identity } = useGetIdentity<{ id: number; username: string; nickname?: string }>();
  const [activeTab, setActiveTab] = useState<TabKey>('friends');
  const [friends, setFriends] = useState<ImFriendRecord[]>([]);
  const [requests, setRequests] = useState<ImFriendRequestRecord[]>([]);
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  const userMap = useMemo(() => {
    const map = new Map<number, SimpleUser>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [friendRes, reqRes] = await Promise.all([
        axiosInstance.get<ImFriendRecord[]>('/im/friend/my-list'),
        axiosInstance.get<ImFriendRequestRecord[]>('/im/friend-request/my-list'),
      ]);
      setFriends(Array.isArray(friendRes.data) ? friendRes.data : []);
      setRequests(Array.isArray(reqRes.data) ? reqRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载好友关系数据失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await axiosInstance.get<{ items: SimpleUser[] }>('/system/user', {
        params: { page: 1, pageSize: 100 },
      });
      setUsers(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch {
      // 无系统用户查询权限时降级以用户 ID 展示
    }
  }, []);

  useEffect(() => {
    loadData();
    loadUsers();
  }, [loadData, loadUsers]);

  const stats = useMemo(() => {
    const pinnedCount = friends.filter((f) => f.pinned).length;
    const blockedCount = friends.filter((f) => f.blocked).length;
    const pendingReceived = requests.filter(
      (r) => r.status === 0 && identity?.id !== undefined && r.toUserId === identity.id,
    ).length;
    return {
      totalFriends: friends.length,
      pinnedCount,
      blockedCount,
      pendingReceived,
    };
  }, [friends, requests, identity?.id]);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <UserAddOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          好友关系与申请管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          管理当前登录账号的好友列表（备注、置顶、免打扰、拉黑与双向解除）及好友申请的发起与审批。
        </p>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 8 }}>
            <Statistic title="我的好友总数" value={stats.totalFriends} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 8 }}>
            <Statistic title="置顶会话好友" value={stats.pinnedCount} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 8 }}>
            <Statistic title="已拉黑好友" value={stats.blockedCount} prefix={<StopOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 8 }}>
            <Statistic
              title="待我审批申请"
              value={stats.pendingReceived}
              prefix={<BellOutlined />}
              valueStyle={stats.pendingReceived > 0 ? { color: '#cf1322' } : undefined}
            />
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          items={[
            {
              key: 'friends',
              label: (
                <span>
                  <TeamOutlined /> 我的好友列表 ({friends.length})
                </span>
              ),
              children: (
                <FriendListTab
                  friends={friends}
                  loading={loading}
                  userMap={userMap}
                  onReload={loadData}
                  onOpenRequestModal={() => setRequestModalOpen(true)}
                />
              ),
            },
            {
              key: 'requests',
              label: (
                <Badge count={stats.pendingReceived} size="small" offset={[8, 0]}>
                  <span>
                    <BellOutlined /> 好友申请记录 ({requests.length})
                  </span>
                </Badge>
              ),
              children: (
                <FriendRequestTab
                  requests={requests}
                  loading={loading}
                  currentUserId={identity?.id}
                  userMap={userMap}
                  onReload={loadData}
                  onOpenRequestModal={() => setRequestModalOpen(true)}
                />
              ),
            },
          ]}
        />
      </Card>

      <FriendRequestModal
        open={requestModalOpen}
        users={users}
        currentUserId={identity?.id}
        onCancel={() => setRequestModalOpen(false)}
        onSuccess={() => {
          setRequestModalOpen(false);
          loadData();
          setActiveTab('requests');
        }}
      />
    </div>
  );
}
