'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Popconfirm, Progress, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined, StopOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  IotOtaFirmware,
  IotOtaTask,
  OTA_TASK_STATUS_OPTIONS,
  SimpleProduct,
  fmtTime,
} from './types';
import { OtaTaskModal } from './OtaTaskModal';

interface Props {
  active: boolean;
  products: SimpleProduct[];
  firmwares: IotOtaFirmware[];
  presetFirmwareId: number | null;
  onClearPreset: () => void;
}

export const OtaTaskTab: React.FC<Props> = ({
  active,
  products,
  firmwares,
  presetFirmwareId,
  onClearPreset,
}) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [items, setItems] = useState<IotOtaTask[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [defaultFwId, setDefaultFwId] = useState<number | null>(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const firmwareMap = useMemo(
    () => new Map(firmwares.map((f) => [f.id, `${f.name} (${f.version})`])),
    [firmwares],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.firmwareId) params.firmwareId = filters.firmwareId;
      if (filters.status !== undefined && filters.status !== null) params.status = filters.status;
      const res = await axiosInstance.get('/iot/ota/task/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载 OTA 升级任务失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  useEffect(() => {
    if (active && presetFirmwareId) {
      setDefaultFwId(presetFirmwareId);
      setModalOpen(true);
      onClearPreset();
    }
  }, [active, presetFirmwareId, onClearPreset]);

  const handleCancelTask = async (id: number) => {
    try {
      await axiosInstance.put(`/iot/ota/task/${id}/cancel`);
      message.success('OTA 升级任务已取消');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '取消任务失败');
    }
  };

  const columns: ColumnsType<IotOtaTask> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '任务名称', dataIndex: 'name', width: 190, ellipsis: true, render: (v: string) => <b>{v}</b> },
    {
      title: '目标固件',
      dataIndex: 'firmwareId',
      width: 190,
      ellipsis: true,
      render: (fid: number) => firmwareMap.get(fid) || `固件 #${fid}`,
    },
    {
      title: '适用产品',
      dataIndex: 'productId',
      width: 145,
      ellipsis: true,
      render: (pid: number) => productMap.get(pid) || `产品 #${pid}`,
    },
    {
      title: '升级范围',
      dataIndex: 'deviceScope',
      width: 140,
      render: (scope: number, r) => {
        if (scope === 2) {
          const cnt = Array.isArray(r.deviceIds) ? r.deviceIds.length : 0;
          return <Tag color="geekblue">指定设备 ({cnt} 台)</Tag>;
        }
        return <Tag>全部设备</Tag>;
      },
    },
    {
      title: '升级进度',
      key: 'progress',
      width: 190,
      render: (_, r) => {
        const pct = r.totalCount > 0 ? Math.min(100, Math.round((r.successCount / r.totalCount) * 100)) : 0;
        const status = r.status === 30 ? 'exception' : r.status === 20 ? 'success' : 'active';
        return (
          <div style={{ minWidth: 140 }}>
            <Progress percent={pct} size="small" status={status} />
            <div style={{ fontSize: 12, color: '#888' }}>{`成功 ${r.successCount} / 目标 ${r.totalCount}`}</div>
          </div>
        );
      },
    },
    {
      title: '任务状态',
      dataIndex: 'status',
      width: 95,
      render: (s: number) => {
        const meta = OTA_TASK_STATUS_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    { title: '创建时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 110,
      fixed: 'right',
      render: (_, r) => (
        <Popconfirm title="确认取消该进行中的 OTA 升级任务？" disabled={r.status !== 10} onConfirm={() => handleCancelTask(r.id)}>
          <Button type="link" size="small" danger icon={<StopOutlined />} disabled={r.status !== 10}>
            取消任务
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="firmwareId" label="目标固件">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 200 }}
              placeholder="全部固件"
              options={firmwares.map((f) => ({ value: f.id, label: `${f.name} (${f.version})` }))}
            />
          </Form.Item>
          <Form.Item name="status" label="任务状态">
            <Select allowClear style={{ width: 120 }} placeholder="全部" options={OTA_TASK_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setDefaultFwId(null); setModalOpen(true); }}>创建升级任务</Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1360 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <OtaTaskModal
        open={modalOpen}
        firmwares={firmwares}
        defaultFirmwareId={defaultFwId}
        onClose={() => setModalOpen(false)}
        onSuccess={loadData}
      />
    </>
  );
};
