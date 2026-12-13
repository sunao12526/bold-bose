'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Col, Form, Input, Modal, Popconfirm, Row, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import {
  CommonStatus,
  MERCHANT_TYPE_MAP,
  MERCHANT_TYPE_OPTIONS,
  STATUS_OPTIONS,
  WmsMerchant,
  formatDateTime,
} from './types';

interface Props {
  active: boolean;
}

export const MerchantTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [list, setList] = useState<WmsMerchant[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameDraft, setNameDraft] = useState('');
  const [filters, setFilters] = useState<{ merchantName?: string; merchantType?: number }>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WmsMerchant | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.merchantName) params.merchantName = filters.merchantName;
      if (filters.merchantType !== undefined) params.merchantType = filters.merchantType;
      const res = await axiosInstance.get('/wms/merchant/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载往来单位失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const openModal = (record?: WmsMerchant) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? {
            merchantCode: record.merchantCode,
            merchantName: record.merchantName,
            merchantType: record.merchantType,
            contactName: record.contactName ?? '',
            mobile: record.mobile ?? '',
            address: record.address ?? '',
            status: record.status,
          }
        : { merchantType: 1, status: 'ENABLE', contactName: '', mobile: '', address: '' },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        merchantCode: v.merchantCode.trim(),
        merchantName: v.merchantName.trim(),
        merchantType: Number(v.merchantType),
        contactName: v.contactName?.trim() ? v.contactName.trim() : null,
        mobile: v.mobile?.trim() ? v.mobile.trim() : null,
        address: v.address?.trim() ? v.address.trim() : null,
        status: v.status as CommonStatus,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/wms/merchant/${editing.id}`, payload);
      else await axiosInstance.post('/wms/merchant', payload);
      message.success(editing ? '往来单位已更新' : '往来单位已创建');
      setOpen(false);
      fetchList();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存往来单位失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/wms/merchant/${id}`);
      message.success('往来单位已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除往来单位失败');
    }
  };

  const triggerSearch = () => {
    setPage(1);
    setFilters((p) => ({ ...p, merchantName: nameDraft.trim() || undefined }));
  };

  const columns: ColumnsType<WmsMerchant> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '单位编码', dataIndex: 'merchantCode', width: 140 },
    { title: '单位名称', dataIndex: 'merchantName', width: 180 },
    {
      title: '单位类型',
      dataIndex: 'merchantType',
      width: 100,
      render: (t: number) => {
        const info = MERCHANT_TYPE_MAP[t] || { label: `类型 ${t}`, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    { title: '联系人', dataIndex: 'contactName', width: 110, render: (v?: string | null) => v || '-' },
    { title: '联系电话', dataIndex: 'mobile', width: 130, render: (v?: string | null) => v || '-' },
    { title: '地址', dataIndex: 'address', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '状态', dataIndex: 'status', width: 85, render: (s: CommonStatus) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag> },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: formatDateTime },
    {
      title: '操作',
      key: 'action',
      width: 130,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该往来单位？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="单位名称" style={{ width: 200 }} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} onPressEnter={triggerSearch} />
        <Select allowClear placeholder="单位类型" style={{ width: 130 }} options={MERCHANT_TYPE_OPTIONS} value={filters.merchantType} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, merchantType: v })); }} />
        <Button type="primary" icon={<SearchOutlined />} onClick={triggerSearch}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增往来单位</Button>
      </Space>
      <Table rowKey="id" loading={loading} columns={columns} dataSource={list} scroll={{ x: 1180 }} pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 家往来单位`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      <Modal forceRender width={620} title={editing ? '编辑往来单位' : '新增往来单位'} open={open} onCancel={() => setOpen(false)} onOk={handleOk} confirmLoading={saving}>
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="merchantCode" label="单位编码" rules={[{ required: true, message: '请输入单位编码' }, { max: 64 }]}><Input placeholder="例如 SUP-001" /></Form.Item></Col>
            <Col span={12}><Form.Item name="merchantName" label="单位名称" rules={[{ required: true, message: '请输入单位名称' }, { max: 128 }]}><Input placeholder="请输入单位名称" /></Form.Item></Col>
            <Col span={12}><Form.Item name="merchantType" label="单位类型" rules={[{ required: true }]}><Select options={MERCHANT_TYPE_OPTIONS} /></Form.Item></Col>
            <Col span={12}><Form.Item name="status" label="状态" rules={[{ required: true }]}><Select options={STATUS_OPTIONS} /></Form.Item></Col>
            <Col span={12}><Form.Item name="contactName" label="联系人" rules={[{ max: 64 }]}><Input placeholder="选填" /></Form.Item></Col>
            <Col span={12}><Form.Item name="mobile" label="联系电话" rules={[{ max: 32 }]}><Input placeholder="选填" /></Form.Item></Col>
          </Row>
          <Form.Item name="address" label="详细地址" rules={[{ max: 255 }]}><Input placeholder="选填联系地址" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};
