'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Button, Card, Tabs } from 'antd';
import { CalendarOutlined, NodeIndexOutlined, PlusOutlined, UnorderedListOutlined, UserOutlined } from '@ant-design/icons';
import { InstanceListTab } from './InstanceListTab';
import { OaLeaveTab } from './OaLeaveTab';
import { StartInstanceModal } from './StartInstanceModal';
import { InstanceDetailDrawer } from './InstanceDetailDrawer';

type TabKey = 'my' | 'all' | 'leave';

export default function BpmInstancePage() {
  const [activeTab, setActiveTab] = useState<TabKey>('my');
  const [startOpen, setStartOpen] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [detailId, setDetailId] = useState<number | null>(null);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            <NodeIndexOutlined style={{ marginRight: 8, color: '#1677ff' }} />
            流程实例管理
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            在线发起审批流程、追踪我发起的与全员流程实例进度、查看完整审批历史、撤回进行中流程及提交 OA 请假单。
          </p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="middle" onClick={() => setStartOpen(true)}>
          发起流程
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'my',
              label: <span><UserOutlined /> 我发起的流程</span>,
              children: (
                <InstanceListTab
                  active={activeTab === 'my'}
                  mode="my"
                  refreshSignal={refreshSignal}
                  onViewDetail={(id) => setDetailId(id)}
                />
              ),
            },
            {
              key: 'all',
              label: <span><UnorderedListOutlined /> 全部流程实例</span>,
              children: (
                <InstanceListTab
                  active={activeTab === 'all'}
                  mode="all"
                  refreshSignal={refreshSignal}
                  onViewDetail={(id) => setDetailId(id)}
                />
              ),
            },
            {
              key: 'leave',
              label: <span><CalendarOutlined /> OA 请假申请</span>,
              children: (
                <OaLeaveTab
                  active={activeTab === 'leave'}
                  onViewInstance={(id) => setDetailId(id)}
                  onCreated={() => setRefreshSignal((v) => v + 1)}
                />
              ),
            },
          ]}
        />
      </Card>

      <StartInstanceModal
        open={startOpen}
        onClose={() => setStartOpen(false)}
        onSuccess={() => setRefreshSignal((v) => v + 1)}
      />

      <InstanceDetailDrawer
        instanceId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}
