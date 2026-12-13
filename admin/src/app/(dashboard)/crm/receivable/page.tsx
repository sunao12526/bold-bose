'use client';

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from 'react';
import { Card, Tabs } from 'antd';
import { AccountBookOutlined, CalendarOutlined, DollarOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { PlanTab } from './PlanTab';
import { ReceivableTab } from './ReceivableTab';
import { ReceivableModal } from './ReceivableModal';
import type { PlanRecord } from './types';

type TabKey = 'plan' | 'receivable';

export default function CrmReceivablePage() {
  const [activeTab, setActiveTab] = useState<TabKey>('plan');
  const [planSignal, setPlanSignal] = useState(0);
  const [recSignal, setRecSignal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [fromPlan, setFromPlan] = useState<PlanRecord | null>(null);
  const [customerMap, setCustomerMap] = useState<Record<number, string>>({});
  const [contractMap, setContractMap] = useState<Record<number, string>>({});

  useEffect(() => {
    Promise.allSettled([
      axiosInstance.get<{ items: { id: number; name: string }[] }>('/crm/customer/page', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get<{ items: { id: number; name: string }[] }>('/crm/contract/page', { params: { page: 1, pageSize: 100 } }),
    ]).then(([cusRes, conRes]) => {
      if (cusRes.status === 'fulfilled') {
        const m: Record<number, string> = {};
        (cusRes.value.data?.items ?? []).forEach((c) => (m[c.id] = c.name));
        setCustomerMap(m);
      }
      if (conRes.status === 'fulfilled') {
        const m: Record<number, string> = {};
        (conRes.value.data?.items ?? []).forEach((c) => (m[c.id] = c.name));
        setContractMap(m);
      }
    });
  }, []);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <h2 style={{ margin: '0 0 16px', fontSize: 20, fontWeight: 600 }}>
        <AccountBookOutlined style={{ marginRight: 8, color: '#1677ff' }} />
        回款管理
      </h2>
      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          items={[
            {
              key: 'plan',
              label: (<span><CalendarOutlined /> 回款计划</span>),
              children: (
                <PlanTab
                  active={activeTab === 'plan'}
                  refreshSignal={planSignal}
                  customerMap={customerMap}
                  contractMap={contractMap}
                  onRegister={(p) => {
                    setFromPlan(p);
                    setModalOpen(true);
                  }}
                />
              ),
            },
            {
              key: 'receivable',
              label: (<span><DollarOutlined /> 回款记录</span>),
              children: (
                <ReceivableTab
                  active={activeTab === 'receivable'}
                  refreshSignal={recSignal}
                  customerMap={customerMap}
                  contractMap={contractMap}
                  onCreate={() => {
                    setFromPlan(null);
                    setModalOpen(true);
                  }}
                  onChanged={() => setPlanSignal((n) => n + 1)}
                />
              ),
            },
          ]}
        />
      </Card>
      <ReceivableModal
        open={modalOpen}
        fromPlan={fromPlan}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setRecSignal((n) => n + 1);
          setPlanSignal((n) => n + 1);
          if (fromPlan) setActiveTab('receivable');
        }}
      />
    </div>
  );
}
