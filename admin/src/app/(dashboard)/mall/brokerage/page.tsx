'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Card, Tabs } from 'antd';
import {
  AccountBookOutlined,
  AuditOutlined,
  ShareAltOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { PromoterTab } from './PromoterTab';
import { RecordTab } from './RecordTab';
import { WithdrawTab } from './WithdrawTab';

type TabKey = 'users' | 'records' | 'withdraws';

export default function MallBrokeragePage() {
  const [activeTab, setActiveTab] = useState<TabKey>('users');

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <ShareAltOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          分销推广管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          管理分销推广员资格与上下级绑定关系，追踪订单返佣流水并手动解冻结算，审核推广员佣金提现申请。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'users',
              label: (
                <span>
                  <TeamOutlined /> 分销推广员
                </span>
              ),
              children: <PromoterTab active={activeTab === 'users'} />,
            },
            {
              key: 'records',
              label: (
                <span>
                  <AccountBookOutlined /> 佣金流水记录
                </span>
              ),
              children: <RecordTab active={activeTab === 'records'} />,
            },
            {
              key: 'withdraws',
              label: (
                <span>
                  <AuditOutlined /> 佣金提现审核
                </span>
              ),
              children: <WithdrawTab active={activeTab === 'withdraws'} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
