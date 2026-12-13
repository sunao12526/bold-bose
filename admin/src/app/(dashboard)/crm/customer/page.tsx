'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Card, Tabs } from 'antd';
import { InboxOutlined, TeamOutlined } from '@ant-design/icons';
import { CustomerTable } from './CustomerTable';

export default function CrmCustomerPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [refreshTick, setRefreshTick] = useState(0);

  const handleMutated = () => setRefreshTick((t) => t + 1);

  return (
    <div style={{ padding: 24 }}>
      <Card title="客户管理与公海">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'all',
              label: <span><TeamOutlined /> 客户列表</span>,
              children: (
                <CustomerTable
                  pool={false}
                  active={activeTab === 'all'}
                  refreshTick={refreshTick}
                  onMutated={handleMutated}
                />
              ),
            },
            {
              key: 'pool',
              label: <span><InboxOutlined /> 公海客户</span>,
              children: (
                <CustomerTable
                  pool
                  active={activeTab === 'pool'}
                  refreshTick={refreshTick}
                  onMutated={handleMutated}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
