'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button } from 'antd';
import { BarChartOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { StatCards } from './StatCards';
import { StatCharts } from './StatCharts';
import { TrendAndRank } from './TrendAndRank';
import type { ApprovedContractItem, ApprovedReceivableItem, StatSummary } from './types';

const EMPTY: StatSummary = {
  clueTotal: 0,
  clueTransformed: 0,
  clueTransformRate: 0,
  customerTotal: 0,
  poolCustomerTotal: 0,
  dealCustomerTotal: 0,
  businessTotal: 0,
  wonBusinessTotal: 0,
  contractCount: 0,
  contractTotalPrice: 0,
  receivableCount: 0,
  receivableTotalPrice: 0,
};

export default function CrmStatisticsPage() {
  const { message } = App.useApp();
  const [data, setData] = useState<StatSummary>(EMPTY);
  const [contracts, setContracts] = useState<ApprovedContractItem[]>([]);
  const [receivables, setReceivables] = useState<ApprovedReceivableItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, conRes, recRes] = await Promise.allSettled([
        axiosInstance.get<StatSummary>('/crm/statistics/summary'),
        axiosInstance.get<{ items: ApprovedContractItem[] }>('/crm/contract/page', {
          params: { page: 1, pageSize: 100, auditStatus: 20 },
        }),
        axiosInstance.get<{ items: ApprovedReceivableItem[] }>('/crm/receivable/page', {
          params: { page: 1, pageSize: 100, auditStatus: 20 },
        }),
      ]);
      if (sumRes.status === 'fulfilled') {
        setData({ ...EMPTY, ...(sumRes.value.data ?? {}) });
      } else {
        message.error(sumRes.reason?.message || '加载 CRM 统计概览失败');
      }
      if (conRes.status === 'fulfilled') {
        setContracts(Array.isArray(conRes.value.data?.items) ? conRes.value.data.items : []);
      }
      if (recRes.status === 'fulfilled') {
        setReceivables(Array.isArray(recRes.value.data?.items) ? recRes.value.data.items : []);
      }
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <BarChartOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          CRM 数据统计与排行
        </h2>
        <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
          刷新
        </Button>
      </div>
      <StatCards data={data} loading={loading} />
      <TrendAndRank contracts={contracts} receivables={receivables} loading={loading} />
      <StatCharts data={data} loading={loading} />
    </div>
  );
}
