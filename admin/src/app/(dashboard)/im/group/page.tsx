'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Card, Col, Input, Row, Select, Space, Statistic } from 'antd';
import {
  AudioMutedOutlined,
  CrownOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useGetIdentity } from '@refinedev/core';
import { axiosInstance } from '@/lib/axios';
import { ImGroupRecord, SimpleUser } from './types';
import { GroupTable } from './GroupTable';
import { GroupFormModal } from './GroupFormModal';
import { GroupDetailDrawer } from './GroupDetailDrawer';

type MutedFilter = 'all' | 'muted' | 'normal';

export default function ImGroupPage() {
  const { message } = App.useApp();
  const { data: identity } = useGetIdentity<{ id: number; username: string; nickname?: string }>();
  const [groups, setGroups] = useState<ImGroupRecord[]>([]);
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [mutedFilter, setMutedFilter] = useState<MutedFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ImGroupRecord | null>(null);
  const [drawerGroupId, setDrawerGroupId] = useState<number | null>(null);

  const userMap = useMemo(() => {
    const map = new Map<number, SimpleUser>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<ImGroupRecord[]>('/im/group/my-list');
      setGroups(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载群组列表失败');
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
      // 无系统用户权限时降级以用户 ID 展示
    }
  }, []);

  useEffect(() => {
    loadGroups();
    loadUsers();
  }, [loadGroups, loadUsers]);

  const filteredGroups = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return groups.filter((g) => {
      if (mutedFilter === 'muted' && !g.mutedAll) return false;
      if (mutedFilter === 'normal' && g.mutedAll) return false;
      if (!kw) return true;
      return g.name.toLowerCase().includes(kw) || String(g.id).includes(kw);
    });
  }, [groups, keyword, mutedFilter]);

  const stats = useMemo(() => ({
    total: groups.length,
    owned: groups.filter((g) => identity?.id !== undefined && g.ownerUserId === identity.id).length,
    mutedAll: groups.filter((g) => g.mutedAll).length,
  }), [groups, identity?.id]);

  const handleToggleMutedAll = async (record: ImGroupRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/im/group/${record.id}`, { mutedAll: checked });
      message.success(checked ? '已开启全员禁言' : '已关闭全员禁言');
      loadGroups();
    } catch (err: any) {
      message.error(err?.message || '修改全员禁言状态失败');
    }
  };

  const handleQuit = async (groupId: number) => {
    try {
      await axiosInstance.post(`/im/group/${groupId}/quit`);
      message.success('已退出该群聊');
      if (drawerGroupId === groupId) setDrawerGroupId(null);
      loadGroups();
    } catch (err: any) {
      message.error(err?.message || '退出群聊失败');
    }
  };

  const handleDismiss = async (groupId: number) => {
    try {
      await axiosInstance.delete(`/im/group/${groupId}`);
      message.success('群聊已解散');
      if (drawerGroupId === groupId) setDrawerGroupId(null);
      loadGroups();
    } catch (err: any) {
      message.error(err?.message || '解散群聊失败');
    }
  };

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <TeamOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          群组与成员管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          创建并维护当前用户参与的群聊，管理群公告、全员禁言、成员邀请、单人禁言及退群/解散操作。
        </p>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card variant="borderless" style={{ borderRadius: 8 }}>
            <Statistic title="已加入正常群组" value={stats.total} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card variant="borderless" style={{ borderRadius: 8 }}>
            <Statistic title="我创建的群组" value={stats.owned} prefix={<CrownOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card variant="borderless" style={{ borderRadius: 8 }}>
            <Statistic title="全员禁言中群组" value={stats.mutedAll} prefix={<AudioMutedOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            placeholder="搜索群名称或群 ID"
            allowClear
            style={{ width: 220 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            prefix={<SearchOutlined />}
          />
          <Select<MutedFilter>
            style={{ width: 150 }}
            value={mutedFilter}
            onChange={setMutedFilter}
            options={[
              { label: '全部禁言状态', value: 'all' },
              { label: '仅看全员禁言', value: 'muted' },
              { label: '仅看正常发言', value: 'normal' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={loadGroups}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setFormOpen(true); }}>
            创建群聊
          </Button>
        </Space>

        <GroupTable
          groups={filteredGroups}
          loading={loading}
          currentUserId={identity?.id}
          userMap={userMap}
          onToggleMutedAll={handleToggleMutedAll}
          onViewMembers={(id) => setDrawerGroupId(id)}
          onEdit={(r) => { setEditing(r); setFormOpen(true); }}
          onQuit={handleQuit}
          onDismiss={handleDismiss}
        />
      </Card>

      <GroupFormModal
        open={formOpen}
        editing={editing}
        users={users}
        currentUserId={identity?.id}
        onCancel={() => setFormOpen(false)}
        onSuccess={() => { setFormOpen(false); loadGroups(); }}
      />
      <GroupDetailDrawer
        open={drawerGroupId !== null}
        groupId={drawerGroupId}
        currentUserId={identity?.id}
        users={users}
        userMap={userMap}
        onClose={() => setDrawerGroupId(null)}
        onGroupChanged={loadGroups}
      />
    </div>
  );
}
