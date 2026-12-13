'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import { ErpWarehouse, STATUS_OPTIONS, fenToYuan, formatYuan, yuanToFen } from './types';

interface Props {
  active: boolean;
  onChanged: () => void;
}

export const WarehouseTab: React.FC<Props> = ({ active, onChanged }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [list, setList] = useState<ErpWarehouse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ name?: string; status?: string }>({});
  const [nameDraft, setNameDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ErpWarehouse | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.name) params.name = filters.name;
      if (filters.status) params.status = filters.status;
      const res = await axiosInstance.get('/erp/warehouse/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载仓库列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const afterChange = () => {
    fetchList();
    onChanged();
  };

  const openModal = (record?: ErpWarehouse) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? {
            name: record.name,
            address: record.address ?? undefined,
            principal: record.principal ?? undefined,
            sort: record.sort,
            remark: record.remark ?? undefined,
            warehousePrice: fenToYuan(record.warehousePrice),
            truckagePrice: fenToYuan(record.truckagePrice),
            status: record.status,
            defaultStatus: record.defaultStatus,
          }
        : { sort: 0, warehousePrice: 0, truckagePrice: 0, status: 'ENABLE', defaultStatus: false },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        ...v,
        address: v.address || null,
        principal: v.principal || null,
        remark: v.remark || null,
        warehousePrice: yuanToFen(v.warehousePrice),
        truckagePrice: yuanToFen(v.truckagePrice),
        defaultStatus: !!v.defaultStatus,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/erp/warehouse/${editing.id}`, payload);
      else await axiosInstance.post('/erp/warehouse', payload);
      message.success(editing ? '仓库已更新' : '仓库已创建');
      setOpen(false);
      afterChange();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const setDefault = async (id: number) => {
    try {
      await axiosInstance.put(`/erp/warehouse/${id}`, { defaultStatus: true });
      message.success('已设为默认仓库');
      afterChange();
    } catch (err: any) {
      message.error(err?.message || '设置失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/erp/warehouse/${id}`);
      message.success('已删除');
      afterChange();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<ErpWarehouse> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '仓库名称',
      dataIndex: 'name',
      render: (n: string, r) => (<Space>{n}{r.defaultStatus && <Tag color="gold">默认</Tag>}</Space>),
    },
    { title: '仓库地址', dataIndex: 'address', render: (v: string) => v || '-' },
    { title: '负责人', dataIndex: 'principal', width: 100, render: (v: string) => v || '-' },
    { title: '仓储费', dataIndex: 'warehousePrice', width: 100, render: formatYuan },
    { title: '搬运费', dataIndex: 'truckagePrice', width: 100, render: formatYuan },
    { title: '排序', dataIndex: 'sort', width: 70 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 210,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" onClick={() => openModal(r)}>编辑</Button>
          {!r.defaultStatus && (
            <Popconfirm title="确认设为默认仓库？" onConfirm={() => setDefault(r.id)}>
              <Button type="link" size="small">设为默认</Button>
            </Popconfirm>
          )}
          <Popconfirm title="确认删除该仓库？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="仓库名称" style={{ width: 180 }} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} onPressEnter={() => { setPage(1); setFilters((p) => ({ ...p, name: nameDraft })); }} />
        <Select allowClear placeholder="状态" style={{ width: 120 }} options={STATUS_OPTIONS} value={filters.status} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, status: v })); }} />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); setFilters((p) => ({ ...p, name: nameDraft })); }}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增仓库</Button>
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1000 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 个仓库`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <Modal forceRender title={editing ? '编辑仓库' : '新增仓库'} open={open} onCancel={() => setOpen(false)} onOk={handleOk} confirmLoading={saving}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="仓库名称" rules={[{ required: true, message: '请输入仓库名称' }, { max: 100, message: '最长 100 个字符' }]}>
            <Input placeholder="请输入仓库名称" />
          </Form.Item>
          <Form.Item name="address" label="仓库地址"><Input maxLength={255} /></Form.Item>
          <Form.Item name="principal" label="负责人"><Input maxLength={64} /></Form.Item>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="warehousePrice" label="仓储费（元）" style={{ width: 160 }}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
            <Form.Item name="truckagePrice" label="搬运费（元）" style={{ width: 160 }}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
            <Form.Item name="sort" label="排序" style={{ width: 120 }}><InputNumber precision={0} style={{ width: '100%' }} /></Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="status" label="状态" style={{ width: 160 }}><Select options={STATUS_OPTIONS} /></Form.Item>
            <Form.Item name="defaultStatus" label="默认仓库" valuePropName="checked"><Switch /></Form.Item>
          </Space>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};
