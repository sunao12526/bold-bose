'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  HrmAttendanceLeave,
  LEAVE_STATUS_OPTIONS,
  LEAVE_TYPE_OPTIONS,
  SimpleEmployee,
  fmtTime,
} from './types';
import { LeaveModal } from './LeaveModal';

interface Props {
  active: boolean;
  employees: SimpleEmployee[];
  onStatsChange: () => void;
}

export const LeaveTab: React.FC<Props> = ({ active, employees, onStatsChange }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [records, setRecords] = useState<HrmAttendanceLeave[]>([]);
  const [employeeId, setEmployeeId] = useState<number | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (employeeId) params.employeeId = employeeId;
      const res = await axiosInstance.get('/hrm/attendance/leave/list', { params });
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载请假记录失败');
    } finally {
      setLoading(false);
    }
  }, [employeeId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const filteredRecords = useMemo(
    () => (statusFilter ? records.filter((r) => r.status === statusFilter) : records),
    [records, statusFilter],
  );

  const handleAudit = async (record: HrmAttendanceLeave, approved: boolean) => {
    try {
      await axiosInstance.put(`/hrm/attendance/leave/${record.id}/audit`, { approved });
      message.success(approved ? '已同意该请假申请' : '已驳回该请假申请');
      loadData();
      onStatsChange();
    } catch (err: any) {
      message.error(err?.message || '请假审批操作失败');
    }
  };

  const columns: ColumnsType<HrmAttendanceLeave> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '请假员工',
      dataIndex: 'employeeId',
      width: 165,
      render: (id: number) => {
        const emp = empMap.get(id);
        return emp ? <span><b>{emp.name}</b> ({emp.jobNumber})</span> : `员工 #${id}`;
      },
    },
    {
      title: '假期类型',
      dataIndex: 'leaveType',
      width: 95,
      render: (v: number) => {
        const meta = LEAVE_TYPE_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '开始时间', dataIndex: 'startTime', width: 160, render: fmtTime },
    { title: '结束时间', dataIndex: 'endTime', width: 160, render: fmtTime },
    {
      title: '天数',
      dataIndex: 'days',
      width: 80,
      render: (v: number) => <b>{v} 天</b>,
    },
    { title: '请假事由', dataIndex: 'reason', ellipsis: true },
    {
      title: '审批状态',
      dataIndex: 'status',
      width: 95,
      render: (v: number) => {
        const meta = LEAVE_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '审批时间', dataIndex: 'auditTime', width: 160, render: fmtTime },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 140,
      render: (_, r) =>
        r.status === 10 ? (
          <Space size={4}>
            <Popconfirm title="确认同意该请假申请？" onConfirm={() => handleAudit(r, true)}>
              <Button type="link" size="small">同意</Button>
            </Popconfirm>
            <Popconfirm title="确认驳回该请假申请？" onConfirm={() => handleAudit(r, false)}>
              <Button type="link" size="small" danger>驳回</Button>
            </Popconfirm>
          </Space>
        ) : (
          <Typography.Text type="secondary">已处理</Typography.Text>
        ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form
          form={filterForm}
          layout="inline"
          onFinish={(v) => {
            setEmployeeId(v.employeeId);
            setStatusFilter(v.status);
          }}
        >
          <Form.Item name="employeeId" label="员工">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 200 }}
              placeholder="全部员工"
              options={employees.map((e) => ({ value: e.id, label: `${e.name} (${e.jobNumber})` }))}
            />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 120 }}
              placeholder="全部状态"
              options={LEAVE_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
            />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setEmployeeId(undefined); setStatusFilter(undefined); }}>
              重置
            </Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
            发起请假申请
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={filteredRecords}
        scroll={{ x: 1320 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <LeaveModal
        open={modalOpen}
        employees={employees}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          loadData();
          onStatsChange();
        }}
      />
    </>
  );
};
