'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Statistic, Tabs } from 'antd';
import {
  CalendarOutlined,
  CarOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { SimpleUser } from './types';
import { MeetingRoomTab } from './MeetingRoomTab';
import { VehicleTab } from './VehicleTab';
import { SealTab } from './SealTab';

interface ResourceSummary {
  activeBookingCount: number;
  pendingVehicleApplies: number;
  pendingSealApplies: number;
}

export default function OaResourcePage() {
  const [activeKey, setActiveKey] = useState('meeting');
  const [summary, setSummary] = useState<ResourceSummary | null>(null);
  const [users, setUsers] = useState<SimpleUser[]>([]);

  const loadAuxData = useCallback(async () => {
    const [sumRes, userRes] = await Promise.allSettled([
      axiosInstance.get('/oa/statistics/summary'),
      axiosInstance.get('/system/user', { params: { page: 1, pageSize: 100 } }),
    ]);
    if (sumRes.status === 'fulfilled') {
      setSummary(sumRes.value.data || null);
    }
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
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="有效会议室预定"
              value={summary?.activeBookingCount ?? 0}
              prefix={<CalendarOutlined style={{ color: '#1677ff' }} />}
              suffix="场"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="待审批用车申请"
              value={summary?.pendingVehicleApplies ?? 0}
              prefix={<CarOutlined style={{ color: '#faad14' }} />}
              suffix="单"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="待审批用印申请"
              value={summary?.pendingSealApplies ?? 0}
              prefix={<SafetyCertificateOutlined style={{ color: '#722ed1' }} />}
              suffix="单"
            />
          </Card>
        </Col>
      </Row>

      <Card title="行政资源管理（会议室 / 公车 / 用印）">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'meeting',
              label: '会议室与预定',
              children: (
                <MeetingRoomTab
                  active={activeKey === 'meeting'}
                  users={users}
                  userMap={userMap}
                  onDataChanged={loadAuxData}
                />
              ),
            },
            {
              key: 'vehicle',
              label: '公车台账与审批',
              children: (
                <VehicleTab
                  active={activeKey === 'vehicle'}
                  userMap={userMap}
                  onDataChanged={loadAuxData}
                />
              ),
            },
            {
              key: 'seal',
              label: '印章台账与用印审批',
              children: (
                <SealTab
                  active={activeKey === 'seal'}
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
