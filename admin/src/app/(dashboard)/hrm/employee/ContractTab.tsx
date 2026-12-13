'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  CONTRACT_STATUS_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  HrmEmployee,
  HrmEmployeeContract,
  fmtDate,
  fmtTime,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  employees: HrmEmployee[];
  onOpenCreate: (employeeId?: number, startDate?: string, title?: string) => void;
}

export const ContractTab: React.FC<Props> = ({
  active,
  refreshTick,
  employees,
  onOpenCreate,
}) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [records, setRecords] = useState<HrmEmployeeContract[]>([]);
  const [employeeId, setEmployeeId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (employeeId) params.employeeId = employeeId;
      const res = await axiosInstance.get('/hrm/contract/list', { params });
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载劳动合同列表失败');
    } finally {
      setLoading(false);
    }
  }, [employeeId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, refreshTick, loadData]);

  const columns: ColumnsType<HrmEmployeeContract> = [
    {
      title: '合同编号',
      dataIndex: 'contractNo',
      width: 190,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '签署员工',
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
      title: '合同类型',
      dataIndex: 'type',
      width: 120,
      render: (v: number) => {
        const meta = CONTRACT_TYPE_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '生效日期', dataIndex: 'startDate', width: 120, render: fmtDate },
    {
      title: '到期日期',
      dataIndex: 'endDate',
      width: 120,
      render: (v?: string | null) => (v ? fmtDate(v) : <Typography.Text type="secondary">无固定期限</Typography.Text>),
    },
    {
      title: '合同状态',
      dataIndex: 'status',
      width: 100,
      render: (v: number) => {
        const meta = CONTRACT_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '签署时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 100,
      render: (_, r) => {
        const nextStart = r.endDate
          ? dayjs(r.endDate).add(1, 'day').format('YYYY-MM-DD')
          : dayjs().format('YYYY-MM-DD');
        return (
          <Button
            type="link"
            size="small"
            onClick={() => onOpenCreate(r.employeeId, nextStart, '续签劳动合同')}
          >
            续签
          </Button>
        );
      },
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form
          form={filterForm}
          layout="inline"
          onFinish={(v) => setEmployeeId(v.employeeId)}
        >
          <Form.Item name="employeeId" label="所属员工">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 220 }}
              placeholder="全部员工"
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.name} (${e.jobNumber})`,
              }))}
            />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setEmployeeId(undefined); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => onOpenCreate(undefined, undefined, '签署劳动合同')}>
            签署新合同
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
        scroll={{ x: 1220 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 份` }}
      />
    </>
  );
};
