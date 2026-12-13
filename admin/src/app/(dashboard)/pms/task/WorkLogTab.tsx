'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  Empty,
  Progress,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
} from 'antd';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  FieldTimeOutlined,
  ReloadOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  PmsWorkItem,
  PmsWorkLog,
  ProjectWorkSummary,
  SimpleProject,
  WORK_ITEM_STATUS_MAP,
  WORK_ITEM_TYPE_MAP,
  formatDateStr,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  projects: SimpleProject[];
  selectedProjectId?: number;
  sessionLogs: PmsWorkLog[];
  onSelectProject: (id?: number) => void;
  onOpenWorkLog: (item: PmsWorkItem) => void;
}

export const WorkLogTab: React.FC<Props> = ({
  active,
  refreshTick,
  projects,
  selectedProjectId,
  sessionLogs,
  onSelectProject,
  onOpenWorkLog,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<ProjectWorkSummary | null>(null);
  const [items, setItems] = useState<PmsWorkItem[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const workItemParams: Record<string, any> = { page: 1, pageSize: 100 };
      if (selectedProjectId) workItemParams.projectId = selectedProjectId;

      const reqs: Promise<any>[] = [
        axiosInstance.get('/pms/work-item/page', { params: workItemParams }),
      ];
      if (selectedProjectId) {
        reqs.push(
          axiosInstance.get('/pms/workbench/summary', { params: { projectId: selectedProjectId } }),
        );
      }

      const [itemsRes, sumRes] = await Promise.all(reqs);
      setItems(itemsRes.data?.items || []);
      setSummary(sumRes ? sumRes.data || null : null);
    } catch (err: any) {
      message.error(err?.message || '加载工时汇总数据失败');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, refreshTick, loadData]);

  const totalEst =
    summary?.estimatedHours ??
    items.reduce((acc, it) => acc + Number(it.estimatedHours || 0), 0);
  const totalAct =
    summary?.actualHours ??
    items.reduce((acc, it) => acc + Number(it.actualHours || 0), 0);
  const burnRate = totalEst > 0 ? Math.round((totalAct / totalEst) * 100) : 0;

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="选择项目查看工时统计（默认汇总全部）"
          style={{ width: 280 }}
          value={selectedProjectId}
          onChange={onSelectProject}
          options={projects.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }))}
        />
        <Button icon={<ReloadOutlined />} onClick={loadData}>
          刷新汇总
        </Button>
      </Space>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="预估总工时"
              value={totalEst}
              precision={1}
              suffix="h"
              prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="实际累计工时"
              value={totalAct}
              precision={1}
              suffix="h"
              prefix={<FieldTimeOutlined style={{ color: '#1677ff' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="工时执行率"
              value={burnRate}
              suffix="%"
              prefix={<SyncOutlined style={{ color: burnRate > 100 ? '#ff4d4f' : '#722ed1' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title={summary ? '项目已完成工作项' : '当前列表工作项'}
              value={summary ? summary.doneCount : items.length}
              suffix={summary ? '条' : '条'}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
            />
          </Card>
        </Col>
      </Row>

      <Card size="small" title="工作项工时明细（点击「登记工时」即时累加）" style={{ marginBottom: 16 }}>
        <Table<PmsWorkItem>
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={items}
          pagination={{ pageSize: 8, showTotal: (t) => `共 ${t} 条` }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 65 },
            {
              title: '类型',
              dataIndex: 'type',
              width: 75,
              render: (t: number) => {
                const m = WORK_ITEM_TYPE_MAP[t] || { label: String(t), color: 'default' };
                return <Tag color={m.color}>{m.label}</Tag>;
              },
            },
            { title: '工作项标题', dataIndex: 'title' },
            {
              title: '状态',
              dataIndex: 'status',
              width: 95,
              render: (s: number) => {
                const m = WORK_ITEM_STATUS_MAP[s] || { label: String(s), color: 'default' };
                return <Tag color={m.color}>{m.label}</Tag>;
              },
            },
            { title: '预估工时', dataIndex: 'estimatedHours', width: 95, render: (v: number) => `${v} h` },
            { title: '实际工时', dataIndex: 'actualHours', width: 95, render: (v: number) => `${v} h` },
            {
              title: '工时消耗',
              key: 'burn',
              width: 140,
              render: (_, r) => {
                const pct =
                  r.estimatedHours > 0 ? Math.min(100, Math.round((r.actualHours / r.estimatedHours) * 100)) : 0;
                return (
                  <Progress
                    percent={pct}
                    size="small"
                    status={r.estimatedHours > 0 && r.actualHours > r.estimatedHours ? 'exception' : 'normal'}
                  />
                );
              },
            },
            {
              title: '操作',
              key: 'action',
              width: 110,
              render: (_, r) => (
                <Button type="link" size="small" icon={<ClockCircleOutlined />} onClick={() => onOpenWorkLog(r)}>
                  登记工时
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Card size="small" title="本次会话工时登记记录">
        {sessionLogs.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="本次会话暂未登记新工时" />
        ) : (
          <Table<PmsWorkLog>
            rowKey="id"
            size="small"
            dataSource={sessionLogs}
            pagination={false}
            columns={[
              { title: '工作项 ID', dataIndex: 'workItemId', width: 90, render: (v: number) => `#${v}` },
              { title: '工作项标题', dataIndex: 'workItemTitle', render: (v?: string) => v || '-' },
              { title: '本次工时', dataIndex: 'hours', width: 100, render: (v: number) => `${v} h` },
              { title: '工作内容', dataIndex: 'content', render: (v?: string | null) => v || '-' },
              { title: '登记时间', dataIndex: 'createdAt', width: 120, render: (v: string) => formatDateStr(v) },
            ]}
          />
        )}
      </Card>
    </div>
  );
};
