'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Statistic, Tabs } from 'antd';
import {
  AuditOutlined,
  CalendarOutlined,
  CarOutlined,
  NotificationOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { OaStatisticsSummary, SimpleUser } from './types';
import { AnnouncementTab } from './AnnouncementTab';
import { ScheduleTab } from './ScheduleTab';

export default function OaNoticePage() {
  const [activeKey, setActiveKey] = useState('announcement');
  const [summary, setSummary] = useState<OaStatisticsSummary | null>(null);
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
        <Col xs={24} sm={12} lg={8} xl={5}>
          <Card size="small">
            <Statistic
              title="已发布公告"
              value={summary?.announcementCount ?? 0}
              prefix={<NotificationOutlined style={{ color: '#1677ff' }} />}
              suffix="条"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={5}>
          <Card size="small">
            <Statistic
              title="有效会议预定"
              value={summary?.activeBookingCount ?? 0}
              prefix={<CalendarOutlined style={{ color: '#52c41a' }} />}
              suffix="场"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={5}>
          <Card size="small">
            <Statistic
              title="待审用车申请"
              value={summary?.pendingVehicleApplies ?? 0}
              prefix={<CarOutlined style={{ color: '#faad14' }} />}
              suffix="单"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={12} xl={4}>
          <Card size="small">
            <Statistic
              title="待审用印"
              value={summary?.pendingSealApplies ?? 0}
              prefix={<SafetyCertificateOutlined style={{ color: '#722ed1' }} />}
              suffix="单"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={12} xl={5}>
          <Card size="small">
            <Statistic
              title="待审费用报销"
              value={summary?.pendingReimbursements ?? 0}
              prefix={<AuditOutlined style={{ color: '#eb2f96' }} />}
              suffix="单"
            />
          </Card>
        </Col>
      </Row>

      <Card title="公告与日程安排">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'announcement',
              label: '企业通知公告',
              children: (
                <AnnouncementTab
                  active={activeKey === 'announcement'}
                  userMap={userMap}
                  onDataChanged={loadAuxData}
                />
              ),
            },
            {
              key: 'schedule',
              label: '我的日程安排',
              children: <ScheduleTab active={activeKey === 'schedule'} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
