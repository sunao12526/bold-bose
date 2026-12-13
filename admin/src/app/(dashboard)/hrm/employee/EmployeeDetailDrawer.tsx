'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Descriptions, Divider, Drawer, Spin, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import {
  CONTRACT_STATUS_OPTIONS,
  CONTRACT_TYPE_OPTIONS,
  HrmEmployee,
  HrmEmployeeContract,
  SimpleDept,
  SimpleInsuranceScheme,
  WORK_STATUS_OPTIONS,
  fmtDate,
  fmtTime,
  fmtYuan,
} from './types';

interface Props {
  open: boolean;
  employeeId: number | null;
  depts: SimpleDept[];
  schemes: SimpleInsuranceScheme[];
  onClose: () => void;
}

export const EmployeeDetailDrawer: React.FC<Props> = ({
  open,
  employeeId,
  depts,
  schemes,
  onClose,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [employee, setEmployee] = useState<HrmEmployee | null>(null);
  const [contracts, setContracts] = useState<HrmEmployeeContract[]>([]);

  const deptMap = useMemo(() => new Map(depts.map((d) => [d.id, d.name])), [depts]);
  const schemeMap = useMemo(() => new Map(schemes.map((s) => [s.id, s])), [schemes]);

  useEffect(() => {
    if (!open || !employeeId) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [empRes, contractRes] = await Promise.all([
          axiosInstance.get(`/hrm/employee/${employeeId}`),
          axiosInstance.get('/hrm/contract/list', { params: { employeeId } }),
        ]);
        if (!cancelled) {
          setEmployee(empRes.data || null);
          setContracts(Array.isArray(contractRes.data) ? contractRes.data : []);
        }
      } catch (err: any) {
        if (!cancelled) message.error(err?.message || '加载员工档案详情失败');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [open, employeeId, message]);

  const statusMeta = WORK_STATUS_OPTIONS.find((o) => o.value === employee?.workStatus);
  const scheme = employee?.schemeId ? schemeMap.get(employee.schemeId) : undefined;

  const contractCols: ColumnsType<HrmEmployeeContract> = [
    {
      title: '合同编号',
      dataIndex: 'contractNo',
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      render: (v: number) => {
        const meta = CONTRACT_TYPE_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '生效日期', dataIndex: 'startDate', render: fmtDate },
    {
      title: '到期日期',
      dataIndex: 'endDate',
      render: (v?: string | null) => (v ? fmtDate(v) : '无固定期限'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (v: number) => {
        const meta = CONTRACT_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
  ];

  return (
    <Drawer
      title={employee ? `员工档案详情 · ${employee.name}` : '员工档案详情'}
      open={open}
      width={680}
      onClose={onClose}
    >
      <Spin spinning={loading}>
        {employee && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="工号">{employee.jobNumber}</Descriptions.Item>
              <Descriptions.Item label="姓名">{employee.name}</Descriptions.Item>
              <Descriptions.Item label="手机号">{employee.mobile}</Descriptions.Item>
              <Descriptions.Item label="邮箱">{employee.email || '-'}</Descriptions.Item>
              <Descriptions.Item label="所属部门">
                {employee.deptId ? deptMap.get(employee.deptId) || `部门 #${employee.deptId}` : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="岗位">{employee.post || '-'}</Descriptions.Item>
              <Descriptions.Item label="在职状态">
                <Tag color={statusMeta?.color}>{statusMeta?.label || employee.workStatus}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="基本工资">
                <b>{fmtYuan(employee.baseSalary)}</b> / 月
              </Descriptions.Item>
              <Descriptions.Item label="社保方案" span={2}>
                {scheme ? `${scheme.name}${scheme.city ? ` (${scheme.city})` : ''}` : employee.schemeId ? `方案 #${employee.schemeId}` : '未关联'}
              </Descriptions.Item>
              <Descriptions.Item label="入职日期">{fmtDate(employee.entryDate)}</Descriptions.Item>
              <Descriptions.Item label="转正日期">{fmtDate(employee.regularDate)}</Descriptions.Item>
              <Descriptions.Item label="离职日期">{fmtDate(employee.quitDate)}</Descriptions.Item>
              <Descriptions.Item label="关联用户ID">{employee.userId ?? '-'}</Descriptions.Item>
              {employee.quitReason && (
                <Descriptions.Item label="离职原因" span={2}>
                  {employee.quitReason}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="建档时间" span={2}>
                {fmtTime(employee.createdAt)}
              </Descriptions.Item>
            </Descriptions>
            <Divider orientation="left">名下劳动合同（{contracts.length} 份）</Divider>
            <Table
              rowKey="id"
              size="small"
              pagination={false}
              columns={contractCols}
              dataSource={contracts}
            />
          </>
        )}
      </Spin>
    </Drawer>
  );
};
