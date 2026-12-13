'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import { CommonStatus, STATUS_OPTIONS, WmsWarehouse, formatDateTime } from './types';

interface Props {
  active: boolean;
}

export const WarehouseTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [list, setList] = useState<WmsWarehouse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameDraft, setNameDraft] = useState('');
  const [filters, setFilters] = useState<{ warehouseName?: string; status?: CommonStatus }>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WmsWarehouse | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.warehouseName) params.warehouseName = filters.warehouseName;
      if (filters.status) params.status = filters.status;
      const res = await axiosInstance.get('/wms/warehouse/page', { params });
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

  const openModal = (record?: WmsWarehouse) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? {
            warehouseCode: record.warehouseCode,
            warehouseName: record.warehouseName,
            status: record.status,
            remark: record.remark ?? '',
          }
        : { status: 'ENABLE', remark: '' },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        warehouseCode: v.warehouseCode.trim(),
        warehouseName: v.warehouseName.trim(),
        status: v.status as CommonStatus,
        remark: v.remark?.trim() ? v.remark.trim() : null,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/wms/warehouse/${editing.id}`, payload);
      else await axiosInstance.post('/wms/warehouse', payload);
      message.success(editing ? '仓库信息已更新' : '仓库已创建');
      setOpen(false);
      fetchList();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存仓库失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/wms/warehouse/${id}`);
      message.success('仓库已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除仓库失败');
    }
  };

  const triggerSearch = () => {
    setPage(1);
    setFilters((prev) => ({ ...prev, warehouseName: nameDraft.trim() || undefined }));
  };

  const columns: ColumnsType<WmsWarehouse> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '仓库编码', dataIndex: 'warehouseCode', width: 160 },
    { title: '仓库名称', dataIndex: 'warehouseName', width: 180 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: CommonStatus) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: formatDateTime },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" onClick={() => openModal(r)}>编辑</Button>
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
        <Input allowClear placeholder="仓库名称" style={{ width: 200 }} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} onPressEnter={triggerSearch} />
        <Select allowClear placeholder="状态" style={{ width: 120 }} options={STATUS_OPTIONS} value={filters.status} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, status: v })); }} />
        <Button type="primary" icon={<SearchOutlined />} onClick={triggerSearch}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增仓库</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 900 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 个仓库`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />

      <Modal forceRender title={editing ? '编辑仓库' : '新增仓库'} open={open} onCancel={() => setOpen(false)} onOk={handleOk} confirmLoading={saving}>
        <Form form={form} layout="vertical">
          <Form.Item name="warehouseCode" label="仓库编码" rules={[{ required: true, message: '请输入仓库编码' }, { max: 64, message: '最长 64 个字符' }]}>
            <Input placeholder="例如 WH-001" />
          </Form.Item>
          <Form.Item name="warehouseName" label="仓库名称" rules={[{ required: true, message: '请输入仓库名称' }, { max: 100, message: '最长 100 个字符' }]}>
            <Input placeholder="请输入仓库名称" />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true, message: '请选择状态' }]}>
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item name="remark" label="备注" rules={[{ max: 500, message: '最长 500 个字符' }]}>
            <Input.TextArea rows={3} maxLength={500} placeholder="仓库位置、库区说明等备注" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
