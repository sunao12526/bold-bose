'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Col, Row, Statistic, Tabs } from 'antd';
import {
  BookOutlined,
  CheckSquareOutlined,
  FileTextOutlined,
  ProjectOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { PmsGlobalWorkbench, PmsProject, SimpleUser } from './types';
import { ProjectTab } from './ProjectTab';
import { IterationTab } from './IterationTab';
import { ProjectOverviewTab } from './ProjectOverviewTab';
import { ProjectModal } from './ProjectModal';
import { MemberDrawer } from './MemberDrawer';
import { IterationModal } from './IterationModal';

export default function PmsProjectPage() {
  const [activeKey, setActiveKey] = useState('project');
  const [summary, setSummary] = useState<PmsGlobalWorkbench | null>(null);
  const [projects, setProjects] = useState<PmsProject[]>([]);
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined);

  const [projectTick, setProjectTick] = useState(0);
  const [iterationTick, setIterationTick] = useState(0);
  const [overviewTick, setOverviewTick] = useState(0);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PmsProject | null>(null);
  const [memberDrawerProject, setMemberDrawerProject] = useState<PmsProject | null>(null);
  const [iterModalOpen, setIterModalOpen] = useState(false);
  const [iterDefaultProjectId, setIterDefaultProjectId] = useState<number | undefined>(undefined);

  const loadAuxData = useCallback(async () => {
    const [sumRes, projRes, userRes] = await Promise.allSettled([
      axiosInstance.get('/pms/workbench/summary'),
      axiosInstance.get('/pms/project/page', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get('/system/user', { params: { page: 1, pageSize: 100 } }),
    ]);
    if (sumRes.status === 'fulfilled') {
      setSummary(sumRes.value.data || null);
    }
    if (projRes.status === 'fulfilled') {
      const list: PmsProject[] = projRes.value.data?.items || [];
      setProjects(list);
      setSelectedProjectId((prev) => prev ?? list[0]?.id);
    }
    if (userRes.status === 'fulfilled') {
      const items = userRes.value.data?.items || [];
      setUsers(Array.isArray(items) ? items : []);
    }
  }, []);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  const handleProjectChanged = () => {
    setProjectTick((t) => t + 1);
    setOverviewTick((t) => t + 1);
    loadAuxData();
  };

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="项目总数"
              value={summary?.projectCount ?? 0}
              prefix={<ProjectOutlined style={{ color: '#1677ff' }} />}
              suffix="个"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="工作项总数"
              value={summary?.workItemCount ?? 0}
              prefix={<CheckSquareOutlined style={{ color: '#52c41a' }} />}
              suffix="条"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="知识库空间"
              value={summary?.libraryCount ?? 0}
              prefix={<BookOutlined style={{ color: '#722ed1' }} />}
              suffix="个"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="有效知识文档"
              value={summary?.docCount ?? 0}
              prefix={<FileTextOutlined style={{ color: '#faad14' }} />}
              suffix="篇"
            />
          </Card>
        </Col>
      </Row>

      <Card title="项目与迭代规划">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'project',
              label: '项目列表',
              children: (
                <ProjectTab
                  active={activeKey === 'project'}
                  refreshTick={projectTick}
                  users={users}
                  onCreate={() => {
                    setEditingProject(null);
                    setProjectModalOpen(true);
                  }}
                  onEdit={(p) => {
                    setEditingProject(p);
                    setProjectModalOpen(true);
                  }}
                  onManageMembers={(p) => setMemberDrawerProject(p)}
                  onViewIterations={(p) => {
                    setSelectedProjectId(p.id);
                    setActiveKey('iteration');
                  }}
                  onViewOverview={(p) => {
                    setSelectedProjectId(p.id);
                    setActiveKey('overview');
                  }}
                  onDataChanged={handleProjectChanged}
                />
              ),
            },
            {
              key: 'iteration',
              label: '迭代规划',
              children: (
                <IterationTab
                  active={activeKey === 'iteration'}
                  refreshTick={iterationTick}
                  projects={projects}
                  selectedProjectId={selectedProjectId}
                  onSelectProject={setSelectedProjectId}
                  onOpenCreate={(pid) => {
                    setIterDefaultProjectId(pid ?? selectedProjectId);
                    setIterModalOpen(true);
                  }}
                />
              ),
            },
            {
              key: 'overview',
              label: '项目统计概览',
              children: (
                <ProjectOverviewTab
                  active={activeKey === 'overview'}
                  refreshTick={overviewTick}
                  projects={projects}
                  users={users}
                  selectedProjectId={selectedProjectId}
                  onSelectProject={setSelectedProjectId}
                />
              ),
            },
          ]}
        />
      </Card>

      <ProjectModal
        open={projectModalOpen}
        editing={editingProject}
        onClose={() => setProjectModalOpen(false)}
        onSuccess={handleProjectChanged}
      />
      <MemberDrawer
        open={Boolean(memberDrawerProject)}
        project={memberDrawerProject}
        users={users}
        onClose={() => setMemberDrawerProject(null)}
      />
      <IterationModal
        open={iterModalOpen}
        projects={projects}
        defaultProjectId={iterDefaultProjectId}
        onClose={() => setIterModalOpen(false)}
        onSuccess={() => setIterationTick((t) => t + 1)}
      />
    </div>
  );
}
