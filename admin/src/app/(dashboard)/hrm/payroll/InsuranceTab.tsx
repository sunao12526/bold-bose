'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  COMMON_STATUS_OPTIONS,
  HrmInsuranceScheme,
  fmtPercent,
  fmtTime,
  fmtYuan,
} from './types';
import { InsuranceModal } from './InsuranceModal';

interface Props {
  active: boolean;
}

export const InsuranceTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [records, setRecords] = useState<HrmInsuranceScheme[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/hrm/insurance-scheme/list');
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载社保缴纳方案失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const columns: ColumnsType<HrmInsuranceScheme> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '方案名称', dataIndex: 'name', width: 210, render: (v: string) => <b>{v}</b> },
    { title: '适用城市', dataIndex: 'city', width: 120, render: (v?: string | null) => v || '-' },
    { title: '基数下限', dataIndex: 'minBase', width: 130, render: (v: number) => fmtYuan(v) },
    { title: '基数上限', dataIndex: 'maxBase', width: 130, render: (v: number) => fmtYuan(v) },
    {
      title: '个人缴纳比例',
      dataIndex: 'personalRate',
      width: 130,
      render: (v: number) => <Tag color="blue">{fmtPercent(v)}</Tag>,
    },
    {
      title: '公司缴纳比例',
      dataIndex: 'companyRate',
      width: 130,
      render: (v: number) => <Tag color="purple">{fmtPercent(v)}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 95,
      render: (v: string) => {
        const meta = COMMON_STATUS_OPTIONS.find((o) => o.value === v);
        return <Tag color={meta?.color}>{meta?.label || v}</Tag>;
      },
    },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: fmtTime },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
            新增社保方案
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
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 套方案` }}
      />
      <InsuranceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={loadData}
      />
    </>
  );
};
