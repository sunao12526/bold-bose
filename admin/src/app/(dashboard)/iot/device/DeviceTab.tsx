'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Input, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  PoweroffOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  DEVICE_STATE_OPTIONS,
  IotDevice,
  IotDeviceGroup,
  SimpleProduct,
  fmtTime,
} from './types';
import { DeviceModal } from './DeviceModal';
import { DeviceShadowDrawer } from './DeviceShadowDrawer';

interface Props {
  active: boolean;
  products: SimpleProduct[];
  groups: IotDeviceGroup[];
  onMutated: () => void;
}

export const DeviceTab: React.FC<Props> = ({ active, products, groups, onMutated }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [items, setItems] = useState<IotDevice[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IotDevice | null>(null);
  const [shadowDevice, setShadowDevice] = useState<IotDevice | null>(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.deviceName?.trim()) params.deviceName = filters.deviceName.trim();
      if (filters.productId) params.productId = filters.productId;
      if (filters.groupId) params.groupId = filters.groupId;
      if (filters.state !== undefined && filters.state !== null) params.state = filters.state;
      const res = await axiosInstance.get('/iot/device/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载设备列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const handleToggleState = async (record: IotDevice) => {
    const nextState = record.state === 1 ? 2 : 1;
    try {
      await axiosInstance.put(`/iot/device/${record.id}/state`, { state: nextState });
      message.success(nextState === 1 ? '设备已设为在线' : '设备已设为离线');
      loadData();
      onMutated();
    } catch (err: any) {
      message.error(err?.message || '切换设备状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/iot/device/${id}`);
      message.success('设备已删除');
      loadData();
      onMutated();
    } catch (err: any) {
      message.error(err?.message || '删除设备失败');
    }
  };

  const columns: ColumnsType<IotDevice> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '设备标识 / 备注',
      dataIndex: 'deviceName',
      width: 190,
      render: (v: string, r) => (
        <div>
          <b>{v}</b>
          {r.nickname && r.nickname !== v && <div style={{ fontSize: 12, color: '#888' }}>{r.nickname}</div>}
        </div>
      ),
    },
    {
      title: '所属产品',
      dataIndex: 'productId',
      width: 150,
      ellipsis: true,
      render: (pid: number) => productMap.get(pid) || `产品 #${pid}`,
    },
    {
      title: 'ProductKey',
      dataIndex: 'productKey',
      width: 165,
      render: (v: string) => <Typography.Text code copyable>{v}</Typography.Text>,
    },
    {
      title: '所属分组',
      dataIndex: 'groupId',
      width: 120,
      render: (gid: number | null) => (gid ? groupMap.get(gid) || `分组 #${gid}` : '-'),
    },
    {
      title: '在线状态',
      dataIndex: 'state',
      width: 95,
      render: (s: number) => {
        const meta = DEVICE_STATE_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    { title: '最后上线时间', dataIndex: 'onlineTime', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 280,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setShadowDevice(r)}>影子/调试</Button>
          <Popconfirm title={r.state === 1 ? '确认将设备设为离线？' : '确认将设备设为在线？'} onConfirm={() => handleToggleState(r)}>
            <Button type="link" size="small" icon={<PoweroffOutlined />}>{r.state === 1 ? '下线' : '上线'}</Button>
          </Popconfirm>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>编辑</Button>
          <Popconfirm title="确认删除该设备？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" style={{ rowGap: 8 }} onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="deviceName" label="设备标识"><Input allowClear placeholder="名称关键字" style={{ width: 140 }} /></Form.Item>
          <Form.Item name="productId" label="产品">
            <Select allowClear style={{ width: 150 }} placeholder="全部产品" options={products.map((p) => ({ value: p.id, label: p.name }))} />
          </Form.Item>
          <Form.Item name="groupId" label="分组">
            <Select allowClear style={{ width: 130 }} placeholder="全部分组" options={groups.map((g) => ({ value: g.id, label: g.name }))} />
          </Form.Item>
          <Form.Item name="state" label="状态">
            <Select allowClear style={{ width: 105 }} placeholder="全部" options={DEVICE_STATE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>注册设备</Button>
          <Button icon={<ReloadOutlined />} onClick={() => { loadData(); onMutated(); }}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1300 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <DeviceModal
        open={modalOpen}
        editing={editing}
        products={products}
        groups={groups}
        onClose={() => setModalOpen(false)}
        onSuccess={() => { loadData(); onMutated(); }}
      />
      <DeviceShadowDrawer
        deviceId={shadowDevice?.id ?? null}
        productName={shadowDevice ? productMap.get(shadowDevice.productId) : undefined}
        groupName={shadowDevice?.groupId ? groupMap.get(shadowDevice.groupId) : undefined}
        onClose={() => setShadowDevice(null)}
        onChanged={() => { loadData(); onMutated(); }}
      />
    </>
  );
};
