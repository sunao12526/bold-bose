'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Col, Row, Statistic, Tabs } from 'antd';
import {
  CheckCircleOutlined,
  TeamOutlined,
  UserDeleteOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  HrmEmployee,
  HrmSummaryBrief,
  SimpleDept,
  SimpleInsuranceScheme,
} from './types';
import { EmployeeTab } from './EmployeeTab';
import { ContractTab } from './ContractTab';
import { ContractModal } from './ContractModal';

export default function HrmEmployeePage() {
  const [activeKey, setActiveKey] = useState('employee');
  const [depts, setDepts] = useState<SimpleDept[]>([]);
  const [schemes, setSchemes] = useState<SimpleInsuranceScheme[]>([]);
  const [employees, setEmployees] = useState<HrmEmployee[]>([]);
  const [summary, setSummary] = useState<HrmSummaryBrief | null>(null);
  const [contractTick, setContractTick] = useState(0);
  const [contractModalOpen, setContractModalOpen] = useState(false);
  const [contractEmpId, setContractEmpId] = useState<number | undefined>(undefined);
  const [contractStartDate, setContractStartDate] = useState<string | undefined>(undefined);
  const [contractTitle, setContractTitle] = useState<string | undefined>(undefined);

  const loadAuxData = useCallback(async () => {
    const [deptRes, schemeRes, empRes, sumRes] = await Promise.allSettled([
      axiosInstance.get('/system/dept'),
      axiosInstance.get('/hrm/insurance-scheme/list'),
      axiosInstance.get('/hrm/employee/page', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get('/hrm/statistics/summary'),
    ]);
    if (deptRes.status === 'fulfilled') {
      setDepts(Array.isArray(deptRes.value.data) ? deptRes.value.data : []);
    }
    if (schemeRes.status === 'fulfilled') {
      setSchemes(Array.isArray(schemeRes.value.data) ? schemeRes.value.data : []);
    }
    if (empRes.status === 'fulfilled') {
      setEmployees(empRes.value.data?.items || []);
    }
    if (sumRes.status === 'fulfilled') {
      setSummary(sumRes.value.data || null);
    }
  }, []);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  const openContractModal = (empId?: number, startDate?: string, title?: string) => {
    setContractEmpId(empId);
    setContractStartDate(startDate);
    setContractTitle(title);
    setContractModalOpen(true);
  };

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="在职员工总数"
              value={summary?.activeEmployeeCount ?? 0}
              prefix={<TeamOutlined style={{ color: '#1677ff' }} />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="正式员工"
              value={summary?.regularCount ?? 0}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="试用期员工"
              value={summary?.probationCount ?? 0}
              prefix={<UserSwitchOutlined style={{ color: '#faad14' }} />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="已离职员工"
              value={summary?.quitCount ?? 0}
              prefix={<UserDeleteOutlined style={{ color: '#8c8c8c' }} />}
              suffix="人"
            />
          </Card>
        </Col>
      </Row>
      <Card title="员工档案与劳动合同">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'employee',
              label: '员工花名册',
              children: (
                <EmployeeTab
                  active={activeKey === 'employee'}
                  depts={depts}
                  schemes={schemes}
                  onDataChanged={() => {
                    loadAuxData();
                    setContractTick((t) => t + 1);
                  }}
                  onQuickContract={(id) => openContractModal(id, undefined, '签署劳动合同')}
                />
              ),
            },
            {
              key: 'contract',
              label: '劳动合同管理',
              children: (
                <ContractTab
                  active={activeKey === 'contract'}
                  refreshTick={contractTick}
                  employees={employees}
                  onOpenCreate={openContractModal}
                />
              ),
            },
          ]}
        />
      </Card>
      <ContractModal
        open={contractModalOpen}
        employees={employees}
        defaultEmployeeId={contractEmpId}
        defaultStartDate={contractStartDate}
        title={contractTitle}
        onClose={() => setContractModalOpen(false)}
        onSuccess={() => setContractTick((t) => t + 1)}
      />
    </div>
  );
}
