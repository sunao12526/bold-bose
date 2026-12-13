'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Input, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, PlusOutlined, ReloadOutlined, RocketOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { IotOtaFirmware, SimpleProduct, fmtBytes, fmtTime } from './types';
import { FirmwareModal } from './FirmwareModal';

interface Props {
  active: boolean;
  products: SimpleProduct[];
  onChanged: () => void;
  onQuickCreateTask: (firmwareId: number) => void;
}

export const FirmwareTab: React.FC<Props> = ({ active, products, onChanged, onQuickCreateTask }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [items, setItems] = useState<IotOtaFirmware[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.productId) params.productId = filters.productId;
      if (filters.name?.trim()) params.name = filters.name.trim();
      const res = await axiosInstance.get('/iot/ota/firmware/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载 OTA 固件列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/iot/ota/firmware/${id}`);
      message.success('OTA 固件已删除');
      loadData();
      onChanged();
    } catch (err: any) {
      message.error(err?.message || '删除固件失败');
    }
  };

  const columns: ColumnsType<IotOtaFirmware> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '固件名称', dataIndex: 'name', width: 180, ellipsis: true, render: (v: string) => <b>{v}</b> },
    {
      title: '适用产品',
      dataIndex: 'productId',
      width: 150,
      ellipsis: true,
      render: (pid: number) => productMap.get(pid) || `产品 #${pid}`,
    },
    { title: '版本号', dataIndex: 'version', width: 110, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '文件大小', dataIndex: 'fileSize', width: 100, render: fmtBytes },
    {
      title: '签名校验',
      key: 'sign',
      width: 170,
      ellipsis: true,
      render: (_, r) => (r.signCode ? `${r.signMethod}: ${r.signCode}` : `${r.signMethod}（未填）`),
    },
    {
      title: '固件地址',
      dataIndex: 'fileUrl',
      width: 220,
      ellipsis: true,
      render: (url: string) => <Typography.Text copyable={{ text: url }} ellipsis>{url}</Typography.Text>,
    },
    { title: '版本说明', dataIndex: 'description', ellipsis: true, render: (v: string) => v || '-' },
    { title: '登记时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 175,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<RocketOutlined />} onClick={() => onQuickCreateTask(r.id)}>
            发起升级
          </Button>
          <Popconfirm title="确认删除该 OTA 固件？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="productId" label="适用产品">
            <Select allowClear style={{ width: 170 }} placeholder="全部产品" options={products.map((p) => ({ value: p.id, label: p.name }))} />
          </Form.Item>
          <Form.Item name="name" label="固件名称">
            <Input allowClear placeholder="名称关键字" style={{ width: 160 }} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>登记固件</Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1420 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <FirmwareModal
        open={modalOpen}
        products={products}
        onClose={() => setModalOpen(false)}
        onSuccess={() => { loadData(); onChanged(); }}
      />
    </>
  );
};
