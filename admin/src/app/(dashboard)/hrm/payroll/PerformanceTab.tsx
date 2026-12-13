'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  HrmPerformanceAssessment,
  PERF_GRADE_COLORS,
  PERF_STATUS_OPTIONS,
  SimpleEmployee,
  fmtTime,
} from './types';
import { PerformanceCreateModal } from './PerformanceCreateModal';
import { PerformanceEvalModal } from './PerformanceEvalModal';

interface Props {
  active: boolean;
  employees: SimpleEmployee[];
}

export const PerformanceTab: React.FC<Props> = ({ active, employees }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [records, setRecords] = useState<HrmPerformanceAssessment[]>([]);
  const [employeeId, setEmployeeId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [evalTarget, setEvalTarget] = useState<HrmPerformanceAssessment | null>(null);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (employeeId) params.employeeId = employeeId;
      const res = await axiosInstance.get('/hrm/performance/list', { params });
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载绩效评估列表失败');
    } finally {
      setLoading(false);
    }
  }, [employeeId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const columns: ColumnsType<HrmPerformanceAssessment> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '考核员工',
      dataIndex: 'employeeId',
      width: 170,
      render: (id: number) => {
        const emp = empMap.get(id);
        return emp ? <span><b>{emp.name}</b> ({emp.jobNumber})</span> : `员工 #${id}`;
      },
    },
    {
      title: '考核周期',
      dataIndex: 'period',
      width: 120,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '考核得分',
      dataIndex: 'score',
      width: 100,
      render: (v?: number | null) => (v !== null && v !== undefined ? <b>{v} 分</b> : '-'),
    },
    {
      title: '评定等级',
      dataIndex: 'grade',
      width: 100,
      render: (v?: string | null) =>
        v ? <Tag color={PERF_GRADE_COLORS[v] || 'default'}>{v} 级</Tag> : '-',
    },
    { title: '考核评语', dataIndex: 'comment', ellipsis: true, render: (v?: string | null) => v || '-' },
    {
      title: '状态',
      dataIndex: 'status',
      width: 95,
      render: (v: number) => {
        const meta = PERF_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '评定时间', dataIndex: 'evalTime', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 110,
      render: (_, r) => (
        <Button type="link" size="small" onClick={() => setEvalTarget(r)}>
          {r.status === 0 ? '评分定级' : '重新评分'}
        </Button>
      ),
    },
  ];

  const evalEmp = evalTarget ? empMap.get(evalTarget.employeeId) : undefined;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => setEmployeeId(v.employeeId)}>
          <Form.Item name="employeeId" label="考核员工">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 220 }}
              placeholder="全部员工"
              options={employees.map((e) => ({ value: e.id, label: `${e.name} (${e.jobNumber})` }))}
            />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setEmployeeId(undefined); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            发起绩效考核
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={records}
        scroll={{ x: 1180 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <PerformanceCreateModal
        open={createOpen}
        employees={employees}
        onClose={() => setCreateOpen(false)}
        onSuccess={loadData}
      />
      <PerformanceEvalModal
        open={!!evalTarget}
        record={evalTarget}
        employeeLabel={evalEmp ? `${evalEmp.name} (${evalEmp.jobNumber})` : undefined}
        onClose={() => setEvalTarget(null)}
        onSuccess={loadData}
      />
    </>
  );
};
