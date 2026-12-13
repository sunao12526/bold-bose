'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Col, Form, Input, Modal, Popconfirm, Row, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import { CommonStatus, STATUS_OPTIONS, WmsItem, WmsItemCategory, formatDateTime } from './types';

interface Props {
  active: boolean;
  categories: WmsItemCategory[];
}

export const ItemTab: React.FC<Props> = ({ active, categories }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [list, setList] = useState<WmsItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [nameDraft, setNameDraft] = useState('');
  const [codeDraft, setCodeDraft] = useState('');
  const [filters, setFilters] = useState<{ itemName?: string; itemCode?: string; categoryId?: number }>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WmsItem | null>(null);
  const [saving, setSaving] = useState(false);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const categoryOptions = useMemo(() => categories.map((c) => ({ label: c.name, value: c.id })), [categories]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.itemName) params.itemName = filters.itemName;
      if (filters.itemCode) params.itemCode = filters.itemCode;
      if (filters.categoryId !== undefined) params.categoryId = filters.categoryId;
      const res = await axiosInstance.get('/wms/item/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载货品列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const openModal = (record?: WmsItem) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? {
            itemCode: record.itemCode,
            itemName: record.itemName,
            categoryId: record.categoryId ?? undefined,
            unit: record.unit || '件',
            skuCode: record.skuCode ?? '',
            spec: record.spec ?? '',
            status: record.status,
            remark: record.remark ?? '',
          }
        : { unit: '件', status: 'ENABLE', skuCode: '', spec: '', remark: '' },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        itemCode: v.itemCode.trim(),
        itemName: v.itemName.trim(),
        categoryId: v.categoryId ?? null,
        unit: v.unit?.trim() || '件',
        skuCode: v.skuCode?.trim() ? v.skuCode.trim() : null,
        spec: v.spec?.trim() ? v.spec.trim() : null,
        status: v.status as CommonStatus,
        remark: v.remark?.trim() ? v.remark.trim() : null,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/wms/item/${editing.id}`, payload);
      else await axiosInstance.post('/wms/item', payload);
      message.success(editing ? '货品已更新' : '货品已创建');
      setOpen(false);
      fetchList();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存货品失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/wms/item/${id}`);
      message.success('货品已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除货品失败');
    }
  };

  const triggerSearch = () => {
    setPage(1);
    setFilters((p) => ({ ...p, itemName: nameDraft.trim() || undefined, itemCode: codeDraft.trim() || undefined }));
  };

  const columns: ColumnsType<WmsItem> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '货品编码', dataIndex: 'itemCode', width: 140 },
    { title: '货品名称', dataIndex: 'itemName', width: 180 },
    { title: '物料分类', dataIndex: 'categoryId', width: 130, render: (id?: number | null) => (id ? categoryMap.get(id) || `#${id}` : '-') },
    { title: '默认 SKU', dataIndex: 'skuCode', width: 130, render: (v?: string | null) => v || '-' },
    { title: '规格型号', dataIndex: 'spec', width: 130, render: (v?: string | null) => v || '-' },
    { title: '单位', dataIndex: 'unit', width: 70 },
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
          <Popconfirm title="确认删除该货品？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="货品名称" style={{ width: 180 }} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} onPressEnter={triggerSearch} />
        <Input allowClear placeholder="货品编码" style={{ width: 160 }} value={codeDraft} onChange={(e) => setCodeDraft(e.target.value)} onPressEnter={triggerSearch} />
        <Select allowClear showSearch optionFilterProp="label" placeholder="物料分类" style={{ width: 170 }} options={categoryOptions} value={filters.categoryId} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, categoryId: v })); }} />
        <Button type="primary" icon={<SearchOutlined />} onClick={triggerSearch}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增货品</Button>
      </Space>
      <Table rowKey="id" loading={loading} columns={columns} dataSource={list} scroll={{ x: 1150 }} pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条货品`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      <Modal forceRender width={640} title={editing ? '编辑货品' : '新增货品'} open={open} onCancel={() => setOpen(false)} onOk={handleOk} confirmLoading={saving}>
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="itemCode" label="货品编码" rules={[{ required: true, message: '请输入货品编码' }, { max: 64 }]}><Input placeholder="例如 ITEM-001" /></Form.Item></Col>
            <Col span={12}><Form.Item name="itemName" label="货品名称" rules={[{ required: true, message: '请输入货品名称' }, { max: 128 }]}><Input placeholder="请输入货品名称" /></Form.Item></Col>
            <Col span={12}><Form.Item name="categoryId" label="物料分类"><Select allowClear showSearch optionFilterProp="label" placeholder="选择分类（可选）" options={categoryOptions} /></Form.Item></Col>
            <Col span={12}><Form.Item name="unit" label="计量单位" rules={[{ required: true, message: '请输入单位' }, { max: 32 }]}><Input placeholder="例如 件、箱、kg" /></Form.Item></Col>
            <Col span={12}><Form.Item name="skuCode" label="默认 SKU 编码" rules={[{ max: 64 }]}><Input placeholder="可选，如 SKU-A01" /></Form.Item></Col>
            <Col span={12}><Form.Item name="spec" label="规格型号" rules={[{ max: 128 }]}><Input placeholder="可选，如 500ml*12瓶/箱" /></Form.Item></Col>
            <Col span={12}><Form.Item name="status" label="状态" rules={[{ required: true }]}><Select options={STATUS_OPTIONS} /></Form.Item></Col>
          </Row>
          <Form.Item name="remark" label="备注" rules={[{ max: 500 }]}><Input.TextArea rows={2} maxLength={500} placeholder="货品存放要求等备注" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};
