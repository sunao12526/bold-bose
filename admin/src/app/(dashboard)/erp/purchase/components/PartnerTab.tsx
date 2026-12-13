'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, Card, Col, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Table, Tag, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, errMsg, type PageResult } from './shared';

export interface PartnerRecord {
  id: number;
  name: string;
  contact?: string | null;
  mobile?: string | null;
  telephone?: string | null;
  email?: string | null;
  fax?: string | null;
  remark?: string | null;
  status: 'ENABLE' | 'DISABLE';
  sort: number;
  taxNo?: string | null;
  taxPercent?: number | null;
  bankName?: string | null;
  bankAccount?: string | null;
  bankAddress?: string | null;
  createdAt: string;
}

interface Props {
  /** supplier=供应商，customer=客户 */
  kind: 'supplier' | 'customer';
  label: string;
}

/** 供应商 / 客户通用管理 Tab（接口：/erp/{kind}/page、POST、PUT/:id、DELETE/:id） */
export default function PartnerTab({ kind, label }: Props) {
  const [form] = Form.useForm();
  const [filters, setFilters] = useState<{ name?: string; mobile?: string; status?: string }>({});
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<PartnerRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<PartnerRecord | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<PageResult<PartnerRecord>>(`/erp/${kind}/page`, {
        params: { page, pageSize, ...query },
      });
      setData(res.data?.items ?? []);
      setTotal(res.data?.total ?? 0);
    } catch (e) {
      message.error(errMsg(e, `加载${label}失败`));
    } finally {
      setLoading(false);
    }
  }, [kind, label, page, pageSize, query]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openModal = (record?: PartnerRecord) => {
    setEditing(record ?? null);
    form.resetFields();
    form.setFieldsValue(record ? { ...record } : { status: 'ENABLE', sort: 0 });
    setOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editing) await axiosInstance.put(`/erp/${kind}/${editing.id}`, values);
      else await axiosInstance.post(`/erp/${kind}`, values);
      message.success('保存成功');
      setOpen(false);
      fetchData();
    } catch (e) {
      message.error(errMsg(e, '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/erp/${kind}/${id}`);
      message.success('删除成功');
      if (data.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
    } catch (e) {
      message.error(errMsg(e, '删除失败'));
    }
  };

  const columns: ColumnsType<PartnerRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: `${label}名称`, dataIndex: 'name' },
    { title: '联系人', dataIndex: 'contact', render: (v) => v || '-' },
    { title: '手机', dataIndex: 'mobile', render: (v) => v || '-' },
    { title: '电话', dataIndex: 'telephone', render: (v) => v || '-' },
    { title: '税号', dataIndex: 'taxNo', render: (v) => v || '-' },
    { title: '税率(%)', dataIndex: 'taxPercent', render: (v) => v ?? '-' },
    { title: '排序', dataIndex: 'sort', width: 70 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (v) => <Tag color={v === 'ENABLE' ? 'green' : 'default'}>{v === 'ENABLE' ? '启用' : '停用'}</Tag>,
    },
    {
      title: '操作',
      width: 140,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title={`确认删除该${label}？`} onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card variant="borderless" styles={{ body: { padding: 0 } }}>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          allowClear placeholder={`${label}名称`} style={{ width: 160 }}
          onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value || undefined }))}
          onPressEnter={() => { setPage(1); setQuery(filters); }}
        />
        <Input
          allowClear placeholder="手机号" style={{ width: 140 }}
          onChange={(e) => setFilters((f) => ({ ...f, mobile: e.target.value || undefined }))}
          onPressEnter={() => { setPage(1); setQuery(filters); }}
        />
        <Select
          allowClear placeholder="状态" style={{ width: 100 }} options={COMMON_STATUS_OPTIONS}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
        />
        <Button type="primary" onClick={() => { setPage(1); setQuery(filters); }}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增{label}</Button>
      </Space>
      <Table
        rowKey="id" size="middle" loading={loading} columns={columns} dataSource={data} scroll={{ x: 1100 }}
        pagination={{
          current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <Modal
        title={editing ? `编辑${label}` : `新增${label}`} open={open} forceRender width={720}
        confirmLoading={saving} onOk={handleSubmit} onCancel={() => setOpen(false)}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label={`${label}名称`} rules={[{ required: true, message: '请输入名称' }]}><Input maxLength={128} /></Form.Item></Col>
            <Col span={12}><Form.Item name="contact" label="联系人"><Input maxLength={64} /></Form.Item></Col>
            <Col span={12}><Form.Item name="mobile" label="手机号码"><Input maxLength={32} /></Form.Item></Col>
            <Col span={12}><Form.Item name="telephone" label="联系电话"><Input maxLength={32} /></Form.Item></Col>
            <Col span={12}><Form.Item name="email" label="电子邮箱"><Input maxLength={128} /></Form.Item></Col>
            <Col span={12}><Form.Item name="fax" label="传真"><Input maxLength={64} /></Form.Item></Col>
            <Col span={12}><Form.Item name="taxNo" label="纳税人识别号"><Input maxLength={64} /></Form.Item></Col>
            <Col span={12}><Form.Item name="taxPercent" label="税率(%)"><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="bankName" label="开户行"><Input maxLength={64} /></Form.Item></Col>
            <Col span={12}><Form.Item name="bankAccount" label="银行账号"><Input maxLength={64} /></Form.Item></Col>
            <Col span={24}><Form.Item name="bankAddress" label="开户地址"><Input maxLength={255} /></Form.Item></Col>
            <Col span={12}><Form.Item name="sort" label="排序"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="status" label="状态"><Select options={COMMON_STATUS_OPTIONS} /></Form.Item></Col>
            <Col span={24}><Form.Item name="remark" label="备注"><Input.TextArea rows={2} maxLength={500} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </Card>
  );
}
