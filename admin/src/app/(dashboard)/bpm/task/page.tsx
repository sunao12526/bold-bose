'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Card, Tabs } from 'antd';
import { AuditOutlined, CheckSquareOutlined, ClockCircleOutlined, SendOutlined } from '@ant-design/icons';
import { TodoTab } from './TodoTab';
import { DoneTab } from './DoneTab';
import { CopyTab } from './CopyTab';
import { InstanceDetailDrawer } from '../instance/InstanceDetailDrawer';

type TabKey = 'todo' | 'done' | 'copy';

export default function BpmTaskPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('todo');
  const [doneRefresh, setDoneRefresh] = useState(0);
  const [detailId, setDetailId] = useState<number | null>(null);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <AuditOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          我的任务与审批
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          集中处理个人待办审批任务（支持审批通过、驳回与转办/委派），回溯已办审批记录，并查阅抄送通知。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'todo',
              label: <span><ClockCircleOutlined /> 待办任务</span>,
              children: (
                <TodoTab
                  active={activeTab === 'todo'}
                  onViewInstance={(id) => setDetailId(id)}
                  onActionDone={() => setDoneRefresh((v) => v + 1)}
                />
              ),
            },
            {
              key: 'done',
              label: <span><CheckSquareOutlined /> 已办任务</span>,
              children: (
                <DoneTab
                  active={activeTab === 'done'}
                  refreshSignal={doneRefresh}
                  onViewInstance={(id) => setDetailId(id)}
                />
              ),
            },
            {
              key: 'copy',
              label: <span><SendOutlined /> 抄送我的</span>,
              children: (
                <CopyTab
                  active={activeTab === 'copy'}
                  onViewInstance={(id) => setDetailId(id)}
                />
              ),
            },
          ]}
        />
      </Card>

      <InstanceDetailDrawer
        instanceId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}
