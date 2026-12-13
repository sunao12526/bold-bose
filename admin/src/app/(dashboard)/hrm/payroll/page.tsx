'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SimpleEmployee } from './types';
import { InsuranceTab } from './InsuranceTab';
import { PayrollTab } from './PayrollTab';
import { PerformanceTab } from './PerformanceTab';

export default function HrmPayrollPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('insurance');
  const [employees, setEmployees] = useState<SimpleEmployee[]>([]);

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
    loadEmployees();
  }, [loadEmployees]);

  return (
    <div style={{ padding: 24 }}>
      <Card title="社保方案、薪资核算与绩效考核">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'insurance',
              label: '社保公积金方案',
              children: <InsuranceTab active={activeKey === 'insurance'} />,
            },
            {
              key: 'payroll',
              label: '月度薪资核算与发放',
              children: <PayrollTab active={activeKey === 'payroll'} employees={employees} />,
            },
            {
              key: 'performance',
              label: '绩效考核评定',
              children: <PerformanceTab active={activeKey === 'performance'} employees={employees} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
