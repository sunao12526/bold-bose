'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  PmsWorkItem,
  PmsWorkLog,
  SimpleProject,
  SimpleUser,
  WORK_ITEM_STATUS_MAP,
} from './types';
import { WorkItemTab } from './WorkItemTab';
import { WorkLogTab } from './WorkLogTab';
import { WorkItemModal } from './WorkItemModal';
import { WorkLogModal } from './WorkLogModal';
import { WorkItemDetailDrawer } from './WorkItemDetailDrawer';

export default function PmsTaskPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('items');
  const [projects, setProjects] = useState<SimpleProject[]>([]);
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined);
  const [refreshTick, setRefreshTick] = useState(0);
  const [sessionLogs, setSessionLogs] = useState<PmsWorkLog[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [createProjectId, setCreateProjectId] = useState<number | undefined>(undefined);
  const [workLogTarget, setWorkLogTarget] = useState<PmsWorkItem | null>(null);
  const [detailTarget, setDetailTarget] = useState<PmsWorkItem | null>(null);

  const loadAuxData = useCallback(async () => {
    const [projRes, userRes] = await Promise.allSettled([
      axiosInstance.get('/pms/project/page', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get('/system/user', { params: { page: 1, pageSize: 100 } }),
    ]);
    if (projRes.status === 'fulfilled') {
      setProjects(projRes.value.data?.items || []);
    }
    if (userRes.status === 'fulfilled') {
      setUsers(userRes.value.data?.items || []);
    }
  }, []);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  const handleStatusChange = async (item: PmsWorkItem, nextStatus: number) => {
    try {
      const res = await axiosInstance.put(`/pms/work-item/${item.id}/status`, {
        status: nextStatus,
      });
      const label = WORK_ITEM_STATUS_MAP[nextStatus]?.label || String(nextStatus);
      const progress = res.data?.projectProgress;
      const suffix = progress !== undefined ? `，项目总进度已更新为 ${progress}%` : '';
      message.success(`工作项状态已流转为「${label}」${suffix}`);
      const updated: PmsWorkItem = res.data?.workItem || { ...item, status: nextStatus };
      setDetailTarget((prev) => (prev && prev.id === item.id ? updated : prev));
      setRefreshTick((t) => t + 1);
    } catch (err: any) {
      message.error(err?.message || '更新工作项状态失败');
    }
  };

  const handleWorkLogSuccess = (log: PmsWorkLog, updatedItem: PmsWorkItem) => {
    setSessionLogs((prev) => [log, ...prev]);
    setDetailTarget((prev) => (prev && prev.id === updatedItem.id ? updatedItem : prev));
    setRefreshTick((t) => t + 1);
  };

  return (
    <div style={{ padding: 24 }}>
      <Card title="工作项与工时登记">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'items',
              label: '工作项管理',
              children: (
                <WorkItemTab
                  active={activeKey === 'items'}
                  refreshTick={refreshTick}
                  projects={projects}
                  users={users}
                  selectedProjectId={selectedProjectId}
                  onSelectProject={setSelectedProjectId}
                  onOpenCreate={(pid) => {
                    setCreateProjectId(pid);
                    setCreateOpen(true);
                  }}
                  onOpenDetail={(item) => setDetailTarget(item)}
                  onOpenWorkLog={(item) => setWorkLogTarget(item)}
                  onStatusChange={handleStatusChange}
                />
              ),
            },
            {
              key: 'worklog',
              label: '工时登记与汇总',
              children: (
                <WorkLogTab
                  active={activeKey === 'worklog'}
                  refreshTick={refreshTick}
                  projects={projects}
                  selectedProjectId={selectedProjectId}
                  sessionLogs={sessionLogs}
                  onSelectProject={setSelectedProjectId}
                  onOpenWorkLog={(item) => setWorkLogTarget(item)}
                />
              ),
            },
          ]}
        />
      </Card>

      <WorkItemModal
        open={createOpen}
        projects={projects}
        users={users}
        defaultProjectId={createProjectId}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => setRefreshTick((t) => t + 1)}
      />
      <WorkLogModal
        open={Boolean(workLogTarget)}
        workItem={workLogTarget}
        onClose={() => setWorkLogTarget(null)}
        onSuccess={handleWorkLogSuccess}
      />
      <WorkItemDetailDrawer
        open={Boolean(detailTarget)}
        workItem={detailTarget}
        projects={projects}
        users={users}
        onClose={() => setDetailTarget(null)}
        onStatusChange={handleStatusChange}
        onOpenWorkLog={(item) => setWorkLogTarget(item)}
      />
    </div>
  );
}
