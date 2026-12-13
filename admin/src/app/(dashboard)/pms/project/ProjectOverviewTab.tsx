'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Progress,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Tag,
} from 'antd';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  FieldTimeOutlined,
  ReloadOutlined,
  SyncOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  PROJECT_STATUS_MAP,
  PmsProject,
  PmsProjectWorkbench,
  SimpleUser,
  formatDateStr,
  formatUserLabel,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  projects: PmsProject[];
  users: SimpleUser[];
  selectedProjectId?: number;
  onSelectProject: (id?: number) => void;
}

export const ProjectOverviewTab: React.FC<Props> = ({
  active,
  refreshTick,
  projects,
  users,
  selectedProjectId,
  onSelectProject,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PmsProjectWorkbench | null>(null);

  const loadSummary = useCallback(async () => {
    if (!selectedProjectId) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.get('/pms/workbench/summary', {
        params: { projectId: selectedProjectId },
      });
      setData(res.data || null);
    } catch (err: any) {
      message.error(err?.message || '获取项目统计概览失败');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, message]);

  useEffect(() => {
    if (active) loadSummary();
  }, [active, refreshTick, loadSummary]);

  const proj = data?.project;
  const statusMeta = proj ? PROJECT_STATUS_MAP[proj.status] : undefined;
  const hoursRate =
    data && data.estimatedHours > 0
      ? Math.min(100, Math.round((data.actualHours / data.estimatedHours) * 100))
      : 0;

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="请选择项目查看统计概览"
          style={{ width: 260 }}
          value={selectedProjectId}
          onChange={onSelectProject}
          options={projects.map((p) => ({
            value: p.id,
            label: `${p.name} (${p.code})`,
          }))}
        />
        <Button icon={<ReloadOutlined />} onClick={loadSummary} disabled={!selectedProjectId}>
          刷新统计
        </Button>
      </Space>

      {!selectedProjectId ? (
        <Empty description="请选择一个项目查看工作项进度与工时统计" style={{ padding: '40px 0' }} />
      ) : (
        <Spin spinning={loading}>
          {data && proj && (
            <>
              <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                <Col xs={24} sm={12} lg={4}>
                  <Card size="small">
                    <Statistic
                      title="待处理工作项"
                      value={data.todoCount}
                      prefix={<UnorderedListOutlined style={{ color: '#8c8c8c' }} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={5}>
                  <Card size="small">
                    <Statistic
                      title="进行中工作项"
                      value={data.doingCount}
                      prefix={<SyncOutlined style={{ color: '#1677ff' }} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={5}>
                  <Card size="small">
                    <Statistic
                      title="已完成工作项"
                      value={data.doneCount}
                      prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={5}>
                  <Card size="small">
                    <Statistic
                      title="预估总工时"
                      value={Number(data.estimatedHours || 0)}
                      precision={1}
                      suffix="h"
                      prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={5}>
                  <Card size="small">
                    <Statistic
                      title="实际消耗工时"
                      value={Number(data.actualHours || 0)}
                      precision={1}
                      suffix="h"
                      prefix={<FieldTimeOutlined style={{ color: '#722ed1' }} />}
                    />
                  </Card>
                </Col>
              </Row>

              <Card size="small" title="项目核心档案与交付进度">
                <Descriptions column={{ xs: 1, sm: 2, lg: 3 }} size="small" bordered>
                  <Descriptions.Item label="项目编码">{proj.code}</Descriptions.Item>
                  <Descriptions.Item label="项目名称">{proj.name}</Descriptions.Item>
                  <Descriptions.Item label="当前状态">
                    <Tag color={statusMeta?.color || 'default'}>
                      {statusMeta?.label || proj.status}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="负责人">
                    {formatUserLabel(proj.ownerUserId, users)}
                  </Descriptions.Item>
                  <Descriptions.Item label="计划周期">
                    {formatDateStr(proj.startDate)} ~ {formatDateStr(proj.endDate)}
                  </Descriptions.Item>
                  <Descriptions.Item label="工作项完成进度">
                    <Progress percent={proj.progress ?? 0} size="small" />
                  </Descriptions.Item>
                  <Descriptions.Item label="工时消耗率" span={1}>
                    <Progress
                      percent={hoursRate}
                      size="small"
                      status={data.actualHours > data.estimatedHours && data.estimatedHours > 0 ? 'exception' : 'normal'}
                    />
                  </Descriptions.Item>
                  <Descriptions.Item label="项目描述" span={2}>
                    {proj.description || '暂无描述'}
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </>
          )}
        </Spin>
      )}
    </div>
  );
};
