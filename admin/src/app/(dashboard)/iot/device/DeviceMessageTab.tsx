'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Form, InputNumber, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { IotDeviceMessage, MESSAGE_TYPE_OPTIONS, fmtTime } from './types';

interface Props {
  active: boolean;
}

export const DeviceMessageTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [items, setItems] = useState<IotDeviceMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.deviceId) params.deviceId = filters.deviceId;
      if (filters.type) params.type = filters.type;
      const res = await axiosInstance.get('/iot/device/message/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载通信日志失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const columns: ColumnsType<IotDeviceMessage> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '设备 ID', dataIndex: 'deviceId', width: 85 },
    { title: '设备标识', dataIndex: 'deviceName', width: 150 },
    {
      title: '方向',
      dataIndex: 'upstream',
      width: 80,
      render: (u: boolean) => <Tag color={u ? 'cyan' : 'geekblue'}>{u ? '上行' : '下行'}</Tag>,
    },
    {
      title: '消息类型',
      dataIndex: 'type',
      width: 100,
      render: (t: string) => {
        const meta = MESSAGE_TYPE_OPTIONS.find((o) => o.value === t);
        return <Tag color={meta?.color || 'default'}>{meta?.label || t}</Tag>;
      },
    },
    {
      title: '方法 (Method)',
      dataIndex: 'method',
      width: 210,
      ellipsis: true,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '消息参数',
      dataIndex: 'params',
      ellipsis: true,
      render: (v: any) => (v ? <Typography.Text code style={{ fontSize: 12 }}>{JSON.stringify(v)}</Typography.Text> : '-'),
    },
    {
      title: '回执',
      dataIndex: 'reply',
      width: 170,
      ellipsis: true,
      render: (v: any) => (v ? JSON.stringify(v) : '-'),
    },
    { title: '通信时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="deviceId" label="设备 ID">
            <InputNumber min={1} precision={0} placeholder="输入设备 ID" style={{ width: 140 }} />
          </Form.Item>
          <Form.Item name="type" label="消息类型">
            <Select allowClear style={{ width: 130 }} placeholder="全部类型" options={MESSAGE_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1180 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
    </>
  );
};
