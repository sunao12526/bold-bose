'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ClockCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  CLOCK_STATUS_OPTIONS,
  HrmAttendanceClock,
  SimpleEmployee,
  fmtClockTime,
  fmtTime,
} from './types';
import { ClockModal } from './ClockModal';

interface Props {
  active: boolean;
  employees: SimpleEmployee[];
}

export const ClockTab: React.FC<Props> = ({ active, employees }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [records, setRecords] = useState<HrmAttendanceClock[]>([]);
  const [employeeId, setEmployeeId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [presetEmpId, setPresetEmpId] = useState<number | undefined>(undefined);
  const [presetDate, setPresetDate] = useState<string | undefined>(undefined);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (employeeId) params.employeeId = employeeId;
      const res = await axiosInstance.get('/hrm/attendance/clock/list', { params });
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载考勤打卡记录失败');
    } finally {
      setLoading(false);
    }
  }, [employeeId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const openClockModal = (empId?: number, dateStr?: string) => {
    setPresetEmpId(empId);
    setPresetDate(dateStr);
    setModalOpen(true);
  };

  const columns: ColumnsType<HrmAttendanceClock> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '员工',
      dataIndex: 'employeeId',
      width: 170,
      render: (id: number) => {
        const emp = empMap.get(id);
        return emp ? (
          <span><b>{emp.name}</b> ({emp.jobNumber})</span>
        ) : (
          `员工 #${id}`
        );
      },
    },
    {
      title: '考勤日期',
      dataIndex: 'clockDate',
      width: 120,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '上班打卡',
      dataIndex: 'clockInAt',
      width: 115,
      render: (v?: string | null) =>
        v ? <Typography.Text type="success">{fmtClockTime(v)}</Typography.Text> : '-',
    },
    {
      title: '下班打卡',
      dataIndex: 'clockOutAt',
      width: 125,
      render: (v?: string | null) =>
        v ? <Typography.Text>{fmtClockTime(v)}</Typography.Text> : <Tag color="default">待下班打卡</Tag>,
    },
    {
      title: '考勤状态',
      dataIndex: 'status',
      width: 110,
      render: (v: number) => {
        const meta = CLOCK_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '打卡地点', dataIndex: 'location', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '最近更新', dataIndex: 'updatedAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 110,
      render: (_, r) => (
        <Button
          type="link"
          size="small"
          onClick={() => openClockModal(r.employeeId, r.clockDate)}
        >
          {r.clockOutAt ? '重新签退' : '下班打卡'}
        </Button>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => setEmployeeId(v.employeeId)}>
          <Form.Item name="employeeId" label="员工筛选">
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
          <Button type="primary" icon={<ClockCircleOutlined />} onClick={() => openClockModal(undefined, undefined)}>
            上下班打卡 / 补卡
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
        scroll={{ x: 1120 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <ClockModal
        open={modalOpen}
        employees={employees}
        defaultEmployeeId={presetEmpId}
        defaultClockDate={presetDate}
        onClose={() => setModalOpen(false)}
        onSuccess={loadData}
      />
    </>
  );
};
