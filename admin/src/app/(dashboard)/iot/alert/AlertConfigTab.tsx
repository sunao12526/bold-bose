'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  ALERT_LEVEL_OPTIONS,
  COMMON_STATUS_OPTIONS,
  IotAlertConfig,
  SimpleProduct,
  fmtTime,
} from './types';
import { AlertConfigModal } from './AlertConfigModal';

interface Props {
  active: boolean;
  products: SimpleProduct[];
}

export const AlertConfigTab: React.FC<Props> = ({ active, products }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [items, setItems] = useState<IotAlertConfig[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IotAlertConfig | null>(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.productId) params.productId = filters.productId;
      if (filters.status) params.status = filters.status;
      const res = await axiosInstance.get('/iot/alert-config/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载告警规则失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const handleToggleStatus = async (record: IotAlertConfig, checked: boolean) => {
    const nextStatus = checked ? 'ENABLE' : 'DISABLE';
    try {
      // 后端 UpdateIotAlertConfigSchema 由 .partial() 派生且 level 带 .default(2)，切换状态时必须附带 level 防止被覆盖为 2
      await axiosInstance.put(`/iot/alert-config/${record.id}`, {
        status: nextStatus,
        level: record.level,
      });
      message.success(checked ? '告警规则已启用' : '告警规则已禁用');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '切换规则状态失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/iot/alert-config/${id}`);
      message.success('告警规则已删除');
      loadData();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<IotAlertConfig> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '规则名称', dataIndex: 'name', width: 170, ellipsis: true, render: (v: string) => <b>{v}</b> },
    {
      title: '所属产品',
      dataIndex: 'productId',
      width: 150,
      ellipsis: true,
      render: (pid: number) => productMap.get(pid) || `产品 #${pid}`,
    },
    {
      title: '触发条件',
      key: 'condition',
      width: 210,
      render: (_, r) => (
        <Typography.Text code>{`${r.identifier} ${r.operator} ${r.threshold}`}</Typography.Text>
      ),
    },
    {
      title: '告警级别',
      dataIndex: 'level',
      width: 90,
      render: (lvl: number) => {
        const meta = ALERT_LEVEL_OPTIONS.find((o) => o.value === lvl);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? lvl}</Tag>;
      },
    },
    {
      title: '启用状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string, r) => (
        <Switch
          checked={s === 'ENABLE'}
          checkedChildren="启用"
          unCheckedChildren="禁用"
          onChange={(checked) => handleToggleStatus(r, checked)}
        />
      ),
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v: string) => v || '-' },
    { title: '创建时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>编辑</Button>
          <Popconfirm title="确认删除该告警规则？" onConfirm={() => handleDelete(r.id)}>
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
          <Form.Item name="productId" label="所属产品">
            <Select allowClear style={{ width: 170 }} placeholder="全部产品" options={products.map((p) => ({ value: p.id, label: p.name }))} />
          </Form.Item>
          <Form.Item name="status" label="规则状态">
            <Select allowClear style={{ width: 120 }} placeholder="全部" options={COMMON_STATUS_OPTIONS} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>新增规则</Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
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
      <AlertConfigModal open={modalOpen} editing={editing} products={products} onClose={() => setModalOpen(false)} onSuccess={loadData} />
    </>
  );
};
