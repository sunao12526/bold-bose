'use client';

import React from 'react';
import { Button, Descriptions, Drawer, Progress, Select, Space, Tag, Typography } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';
import {
  PmsWorkItem,
  SimpleProject,
  SimpleUser,
  WORK_ITEM_PRIORITY_MAP,
  WORK_ITEM_STATUS_MAP,
  WORK_ITEM_STATUS_OPTIONS,
  WORK_ITEM_TYPE_MAP,
  formatDateStr,
  formatUserLabel,
} from './types';

interface Props {
  open: boolean;
  workItem: PmsWorkItem | null;
  projects: SimpleProject[];
  users: SimpleUser[];
  onClose: () => void;
  onStatusChange: (item: PmsWorkItem, status: number) => void;
  onOpenWorkLog: (item: PmsWorkItem) => void;
}

export const WorkItemDetailDrawer: React.FC<Props> = ({
  open,
  workItem,
  projects,
  users,
  onClose,
  onStatusChange,
  onOpenWorkLog,
}) => {
  const project = workItem ? projects.find((p) => p.id === workItem.projectId) : undefined;
  const typeMeta = workItem ? WORK_ITEM_TYPE_MAP[workItem.type] : undefined;
  const prioMeta = workItem ? WORK_ITEM_PRIORITY_MAP[workItem.priority] : undefined;
  const statusMeta = workItem ? WORK_ITEM_STATUS_MAP[workItem.status] : undefined;
  const hoursPercent =
    workItem && workItem.estimatedHours > 0
      ? Math.min(100, Math.round((workItem.actualHours / workItem.estimatedHours) * 100))
      : 0;

  return (
    <Drawer
      title={workItem ? `工作项详情 #${workItem.id}` : '工作项详情'}
      open={open}
      onClose={onClose}
      width={560}
      extra={
        workItem && (
          <Space>
            <Select
              size="small"
              value={workItem.status}
              style={{ width: 105 }}
              options={WORK_ITEM_STATUS_OPTIONS}
              onChange={(val) => onStatusChange(workItem, val)}
            />
            <Button
              type="primary"
              size="small"
              icon={<ClockCircleOutlined />}
              onClick={() => onOpenWorkLog(workItem)}
            >
              登记工时
            </Button>
          </Space>
        )
      }
    >
      {workItem && (
        <>
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            {workItem.title}
          </Typography.Title>
          <Descriptions column={2} size="small" bordered style={{ marginBottom: 16 }}>
            <Descriptions.Item label="所属项目" span={2}>
              {project ? `${project.name} (${project.code})` : `项目 #${workItem.projectId}`}
            </Descriptions.Item>
            <Descriptions.Item label="类型">
              <Tag color={typeMeta?.color || 'default'}>{typeMeta?.label || workItem.type}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="优先级">
              <Tag color={prioMeta?.color || 'default'}>{prioMeta?.label || workItem.priority}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="当前状态">
              <Tag color={statusMeta?.color || 'default'}>{statusMeta?.label || workItem.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="迭代 ID">
              {workItem.iterationId ? `#${workItem.iterationId}` : '未关联迭代'}
            </Descriptions.Item>
            <Descriptions.Item label="指派人">
              {formatUserLabel(workItem.assigneeUserId, users)}
            </Descriptions.Item>
            <Descriptions.Item label="创建人">
              {formatUserLabel(workItem.creatorId, users)}
            </Descriptions.Item>
            <Descriptions.Item label="预估工时">{workItem.estimatedHours} h</Descriptions.Item>
            <Descriptions.Item label="实际工时">{workItem.actualHours} h</Descriptions.Item>
            <Descriptions.Item label="工时进度" span={2}>
              <Progress
                percent={hoursPercent}
                size="small"
                status={
                  workItem.estimatedHours > 0 && workItem.actualHours > workItem.estimatedHours
                    ? 'exception'
                    : 'normal'
                }
              />
            </Descriptions.Item>
            <Descriptions.Item label="截止日期">{formatDateStr(workItem.dueDate)}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{formatDateStr(workItem.createdAt)}</Descriptions.Item>
          </Descriptions>
          <Typography.Text strong>详细描述</Typography.Text>
          <div
            style={{
              marginTop: 8,
              padding: 12,
              background: '#fafafa',
              borderRadius: 6,
              whiteSpace: 'pre-wrap',
              minHeight: 80,
            }}
          >
            {workItem.description || '暂无详细描述'}
          </div>
        </>
      )}
    </Drawer>
  );
};
