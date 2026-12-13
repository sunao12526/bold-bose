'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Input, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  HrmEmployee,
  SimpleDept,
  SimpleInsuranceScheme,
  WORK_STATUS_OPTIONS,
  fmtDate,
  fmtYuan,
} from './types';
import { EmployeeModal } from './EmployeeModal';
import { QuitModal } from './QuitModal';
import { EmployeeDetailDrawer } from './EmployeeDetailDrawer';

interface Props {
  active: boolean;
  depts: SimpleDept[];
  schemes: SimpleInsuranceScheme[];
  onDataChanged: () => void;
  onQuickContract: (employeeId: number) => void;
}

export const EmployeeTab: React.FC<Props> = ({
  active,
  depts,
  schemes,
  onDataChanged,
  onQuickContract,
}) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [records, setRecords] = useState<HrmEmployee[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HrmEmployee | null>(null);
  const [quitTarget, setQuitTarget] = useState<HrmEmployee | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);

  const deptMap = useMemo(() => new Map(depts.map((d) => [d.id, d.name])), [depts]);
  const schemeMap = useMemo(() => new Map(schemes.map((s) => [s.id, s.name])), [schemes]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.name?.trim()) params.name = filters.name.trim();
      if (filters.jobNumber?.trim()) params.jobNumber = filters.jobNumber.trim();
      if (filters.deptId) params.deptId = filters.deptId;
      if (filters.workStatus) params.workStatus = filters.workStatus;
      const res = await axiosInstance.get('/hrm/employee/page', { params });
      setRecords(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载员工档案失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const handleRegularize = async (emp: HrmEmployee) => {
    try {
      await axiosInstance.put(`/hrm/employee/${emp.id}/regular`);
      message.success(`${emp.name} 已办理转正`);
      loadData();
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '员工转正失败');
    }
  };

  const columns: ColumnsType<HrmEmployee> = [
    {
      title: '工号',
      dataIndex: 'jobNumber',
      width: 130,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    { title: '姓名', dataIndex: 'name', width: 100, render: (v: string) => <b>{v}</b> },
    { title: '手机号', dataIndex: 'mobile', width: 130 },
    {
      title: '所属部门',
      dataIndex: 'deptId',
      width: 130,
      render: (id?: number | null) => (id ? deptMap.get(id) || `部门 #${id}` : '-'),
    },
    { title: '岗位', dataIndex: 'post', width: 130, ellipsis: true, render: (v?: string | null) => v || '-' },
    {
      title: '在职状态',
      dataIndex: 'workStatus',
      width: 100,
      render: (v: number) => {
        const meta = WORK_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    {
      title: '基本工资',
      dataIndex: 'baseSalary',
      width: 120,
      render: (v: number) => fmtYuan(v),
    },
    {
      title: '社保方案',
      dataIndex: 'schemeId',
      width: 140,
      ellipsis: true,
      render: (id?: number | null) => (id ? schemeMap.get(id) || `方案 #${id}` : '-'),
    },
    { title: '入职日期', dataIndex: 'entryDate', width: 115, render: fmtDate },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 260,
      render: (_, r) => (
        <Space size={4} wrap>
          <Button type="link" size="small" onClick={() => setDetailId(r.id)}>详情</Button>
          <Button type="link" size="small" onClick={() => { setEditing(r); setModalOpen(true); }}>编辑</Button>
          {r.workStatus === 2 && (
            <Popconfirm title={`确认将 ${r.name} 办理转正？`} onConfirm={() => handleRegularize(r)}>
              <Button type="link" size="small">转正</Button>
            </Popconfirm>
          )}
          <Button type="link" size="small" onClick={() => onQuickContract(r.id)}>签合同</Button>
          {r.workStatus !== 3 && (
            <Button type="link" size="small" danger onClick={() => setQuitTarget(r)}>离职</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="name" label="姓名"><Input allowClear placeholder="按姓名搜索" style={{ width: 130 }} /></Form.Item>
          <Form.Item name="jobNumber" label="工号"><Input allowClear placeholder="按工号搜索" style={{ width: 130 }} /></Form.Item>
          {depts.length > 0 && (
            <Form.Item name="deptId" label="部门">
              <Select allowClear style={{ width: 140 }} placeholder="全部部门" options={depts.map((d) => ({ value: d.id, label: d.name }))} />
            </Form.Item>
          )}
          <Form.Item name="workStatus" label="状态">
            <Select allowClear style={{ width: 120 }} placeholder="全部状态" options={WORK_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>办理入职</Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={records}
        scroll={{ x: 1380 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 人`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <EmployeeModal
        open={modalOpen}
        editing={editing}
        depts={depts}
        schemes={schemes}
        onClose={() => setModalOpen(false)}
        onSuccess={() => { loadData(); onDataChanged(); }}
      />
      <QuitModal
        open={!!quitTarget}
        employee={quitTarget}
        onClose={() => setQuitTarget(null)}
        onSuccess={() => { loadData(); onDataChanged(); }}
      />
      <EmployeeDetailDrawer
        open={detailId !== null}
        employeeId={detailId}
        depts={depts}
        schemes={schemes}
        onClose={() => setDetailId(null)}
      />
    </>
  );
};
