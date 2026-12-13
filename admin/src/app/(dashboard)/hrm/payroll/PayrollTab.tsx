'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, DatePicker, Form, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CalculatorOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  HrmPayrollRecord,
  PAYROLL_STATUS_OPTIONS,
  SimpleEmployee,
  fmtTime,
  fmtYuan,
} from './types';
import { PayrollCalcModal } from './PayrollCalcModal';

interface Props {
  active: boolean;
  employees: SimpleEmployee[];
}

export const PayrollTab: React.FC<Props> = ({ active, employees }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [records, setRecords] = useState<HrmPayrollRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [recalcTarget, setRecalcTarget] = useState<HrmPayrollRecord | null>(null);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.employeeId) params.employeeId = filters.employeeId;
      if (filters.month) params.month = filters.month.format('YYYY-MM');
      if (filters.status !== undefined && filters.status !== null) params.status = filters.status;
      const res = await axiosInstance.get('/hrm/payroll/page', { params });
      setRecords(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载月度薪资台账失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const handlePay = async (record: HrmPayrollRecord) => {
    try {
      await axiosInstance.put(`/hrm/payroll/${record.id}/pay`);
      message.success('薪资已确认发放');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '确认发放薪资失败');
    }
  };

  const columns: ColumnsType<HrmPayrollRecord> = [
    {
      title: '月份',
      dataIndex: 'month',
      width: 95,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '员工',
      dataIndex: 'employeeId',
      width: 160,
      render: (id: number) => {
        const emp = empMap.get(id);
        return emp ? <span><b>{emp.name}</b> ({emp.jobNumber})</span> : `员工 #${id}`;
      },
    },
    { title: '基本工资', dataIndex: 'baseSalary', width: 115, render: fmtYuan },
    { title: '奖金', dataIndex: 'bonus', width: 105, render: fmtYuan },
    { title: '津贴', dataIndex: 'allowance', width: 105, render: fmtYuan },
    { title: '个人社保', dataIndex: 'personalInsurance', width: 110, render: fmtYuan },
    { title: '公司社保', dataIndex: 'companyInsurance', width: 110, render: fmtYuan },
    { title: '个税', dataIndex: 'incomeTax', width: 105, render: fmtYuan },
    {
      title: '实发工资',
      dataIndex: 'actualPay',
      width: 125,
      render: (v: number) => <Typography.Text strong type="success">{fmtYuan(v)}</Typography.Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (v: number) => {
        const meta = PAYROLL_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '发放时间', dataIndex: 'payTime', width: 160, render: fmtTime },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 150,
      render: (_, r) =>
        r.status === 0 ? (
          <Space size={4}>
            <Button type="link" size="small" onClick={() => { setRecalcTarget(r); setModalOpen(true); }}>
              重算
            </Button>
            <Popconfirm title={`确认已向该员工发放 ${fmtYuan(r.actualPay)}？`} onConfirm={() => handlePay(r)}>
              <Button type="link" size="small">确认发薪</Button>
            </Popconfirm>
          </Space>
        ) : (
          <Typography.Text type="secondary">已发放</Typography.Text>
        ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="employeeId" label="员工">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 190 }}
              placeholder="全部员工"
              options={employees.map((e) => ({ value: e.id, label: `${e.name} (${e.jobNumber})` }))}
            />
          </Form.Item>
          <Form.Item name="month" label="月份">
            <DatePicker picker="month" format="YYYY-MM" style={{ width: 130 }} placeholder="选择月份" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 110 }}
              placeholder="全部"
              options={PAYROLL_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
            />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<CalculatorOutlined />} onClick={() => { setRecalcTarget(null); setModalOpen(true); }}>
            自动核算月薪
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
        scroll={{ x: 1460 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <PayrollCalcModal
        open={modalOpen}
        employees={employees}
        defaultRecord={recalcTarget}
        onClose={() => setModalOpen(false)}
        onSuccess={loadData}
      />
    </>
  );
};
