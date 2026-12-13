'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { HrmStatisticsSummary, SimpleEmployee } from './types';
import { StatsOverview } from './StatsOverview';
import { ClockTab } from './ClockTab';
import { LeaveTab } from './LeaveTab';

export default function HrmAttendancePage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('clock');
  const [employees, setEmployees] = useState<SimpleEmployee[]>([]);
  const [summary, setSummary] = useState<HrmStatisticsSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const res = await axiosInstance.get('/hrm/statistics/summary');
      setSummary(res.data || null);
    } catch {
      // 若无统计权限静默忽略，避免阻断主考勤功能
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/hrm/employee/page', {
        params: { page: 1, pageSize: 100 },
      });
      setEmployees(res.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载员工列表失败');
    }
  }, [message]);

  useEffect(() => {
    loadSummary();
    loadEmployees();
  }, [loadSummary, loadEmployees]);

  return (
    <div style={{ padding: 24 }}>
      <StatsOverview summary={summary} loading={summaryLoading} />
      <Card title="考勤打卡与请假审批">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'clock',
              label: '考勤打卡记录',
              children: <ClockTab active={activeKey === 'clock'} employees={employees} />,
            },
            {
              key: 'leave',
              label: '请假申请与审批',
              children: (
                <LeaveTab
                  active={activeKey === 'leave'}
                  employees={employees}
                  onStatsChange={loadSummary}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
