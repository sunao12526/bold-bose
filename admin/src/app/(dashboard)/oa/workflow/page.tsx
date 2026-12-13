'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Statistic, Tabs } from 'antd';
import {
  AuditOutlined,
  CheckCircleOutlined,
  FileTextOutlined,
  PayCircleOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { OaOfficialDoc, OaReimbursement, SimpleUser } from './types';
import { ReimbursementTab } from './ReimbursementTab';
import { OfficialDocTab } from './OfficialDocTab';

interface WorkflowStats {
  pendingReimbursements: number;
  unpaidReimbursements: number;
  pendingDocs: number;
  handledDocs: number;
}

export default function OaWorkflowPage() {
  const [activeKey, setActiveKey] = useState('reimbursement');
  const [stats, setStats] = useState<WorkflowStats>({
    pendingReimbursements: 0,
    unpaidReimbursements: 0,
    pendingDocs: 0,
    handledDocs: 0,
  });
  const [users, setUsers] = useState<SimpleUser[]>([]);

  const loadAuxData = useCallback(async () => {
    const [sumRes, reimbRes, docRes, userRes] = await Promise.allSettled([
      axiosInstance.get('/oa/statistics/summary'),
      axiosInstance.get('/oa/reimbursement/list'),
      axiosInstance.get('/oa/official-doc/list'),
      axiosInstance.get('/system/user', { params: { page: 1, pageSize: 100 } }),
    ]);

    const reimbList: OaReimbursement[] =
      reimbRes.status === 'fulfilled' && Array.isArray(reimbRes.value.data)
        ? reimbRes.value.data
        : [];
    const docList: OaOfficialDoc[] =
      docRes.status === 'fulfilled' && Array.isArray(docRes.value.data)
        ? docRes.value.data
        : [];

    const pendingFromSummary =
      sumRes.status === 'fulfilled' && typeof sumRes.value.data?.pendingReimbursements === 'number'
        ? sumRes.value.data.pendingReimbursements
        : reimbList.filter((r) => r.status === 10).length;

    setStats({
      pendingReimbursements: pendingFromSummary,
      unpaidReimbursements: reimbList.filter((r) => r.status === 20).length,
      pendingDocs: docList.filter((d) => d.status === 0).length,
      handledDocs: docList.filter((d) => d.status === 1).length,
    });

    if (userRes.status === 'fulfilled') {
      const list = userRes.value.data?.items;
      setUsers(Array.isArray(list) ? list : []);
    }
  }, []);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  const userMap = useMemo(() => {
    const map: Record<number, SimpleUser> = {};
    users.forEach((u) => {
      map[u.id] = u;
    });
    return map;
  }, [users]);

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="待审批报销单"
              value={stats.pendingReimbursements}
              prefix={<AuditOutlined style={{ color: '#faad14' }} />}
              suffix="单"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="已批待打款报销"
              value={stats.unpaidReimbursements}
              prefix={<PayCircleOutlined style={{ color: '#1677ff' }} />}
              suffix="单"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="待签发/签收公文"
              value={stats.pendingDocs}
              prefix={<FileTextOutlined style={{ color: '#722ed1' }} />}
              suffix="份"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="已签办归档公文"
              value={stats.handledDocs}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              suffix="份"
            />
          </Card>
        </Col>
      </Row>

      <Card title="费用报销与公文流转">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'reimbursement',
              label: '费用与差旅报销',
              children: (
                <ReimbursementTab
                  active={activeKey === 'reimbursement'}
                  users={users}
                  userMap={userMap}
                  onDataChanged={loadAuxData}
                />
              ),
            },
            {
              key: 'official-doc',
              label: '公文收发流转',
              children: (
                <OfficialDocTab
                  active={activeKey === 'official-doc'}
                  userMap={userMap}
                  onDataChanged={loadAuxData}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
