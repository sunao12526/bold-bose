'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Card, Tabs } from 'antd';
import { DatabaseOutlined, FundProjectionScreenOutlined, ProjectOutlined } from '@ant-design/icons';
import { ProjectListTab } from './ProjectListTab';
import { DataTestTab } from './DataTestTab';

type TabKey = 'project' | 'data';

export default function ReportGoViewPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('project');

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <FundProjectionScreenOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          GoView 可视化大屏管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          管理 BI 大屏项目、发布状态与 JSON 画布设计配置，在线调试只读 SQL 与 HTTP 动态图表数据源。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'project',
              label: <span><ProjectOutlined /> 大屏项目管理</span>,
              children: <ProjectListTab active={activeTab === 'project'} />,
            },
            {
              key: 'data',
              label: <span><DatabaseOutlined /> 数据源查询测试（SQL / HTTP）</span>,
              children: <DataTestTab />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
