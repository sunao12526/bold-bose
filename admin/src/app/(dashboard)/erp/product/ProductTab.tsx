'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, TreeSelect } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import { ErpCategory, ErpProduct, ErpUnit, STATUS_OPTIONS, buildCategoryTree, fenToYuan, formatYuan, yuanToFen } from './types';

interface Props {
  active: boolean;
  categories: ErpCategory[];
  units: ErpUnit[];
}

export const ProductTab: React.FC<Props> = ({ active, categories, units }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [list, setList] = useState<ErpProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ name?: string; barCode?: string; categoryId?: number }>({});
  const [draft, setDraft] = useState<{ name?: string; barCode?: string }>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ErpProduct | null>(null);
  const [saving, setSaving] = useState(false);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u.name])), [units]);
  const categoryTree = useMemo(() => {
    const toNode = (c: ErpCategory): any => ({ value: c.id, title: c.name, children: (c.children || []).map(toNode) });
    return buildCategoryTree(categories).map(toNode);
  }, [categories]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.name) params.name = filters.name;
      if (filters.barCode) params.barCode = filters.barCode;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      const res = await axiosInstance.get('/erp/product/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载产品列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  const openModal = (record?: ErpProduct) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? {
            name: record.name,
            barCode: record.barCode,
            categoryId: record.categoryId,
            unitId: record.unitId,
            status: record.status,
            standard: record.standard ?? undefined,
            remark: record.remark ?? undefined,
            expiryDay: record.expiryDay ?? undefined,
            weight: record.weight ?? undefined,
            purchasePrice: fenToYuan(record.purchasePrice),
            salePrice: fenToYuan(record.salePrice),
            minPrice: fenToYuan(record.minPrice),
          }
        : { status: 'ENABLE', purchasePrice: 0, salePrice: 0, minPrice: 0 },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      // 金额：表单为元，接口为分
      const payload = {
        ...v,
        standard: v.standard || null,
        remark: v.remark || null,
        expiryDay: v.expiryDay ?? null,
        weight: v.weight ?? null,
        purchasePrice: yuanToFen(v.purchasePrice),
        salePrice: yuanToFen(v.salePrice),
        minPrice: yuanToFen(v.minPrice),
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/erp/product/${editing.id}`, payload);
      else await axiosInstance.post('/erp/product', payload);
      message.success(editing ? '产品已更新' : '产品已创建');
      setOpen(false);
      fetchList();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/erp/product/${id}`);
      message.success('已删除');
      fetchList();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<ErpProduct> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '产品名称', dataIndex: 'name', width: 180 },
    { title: '条码', dataIndex: 'barCode', width: 150 },
    { title: '分类', dataIndex: 'categoryId', width: 120, render: (id: number) => categoryMap.get(id) || `#${id}` },
    { title: '单位', dataIndex: 'unitId', width: 80, render: (id: number) => unitMap.get(id) || `#${id}` },
    { title: '规格', dataIndex: 'standard', width: 120, render: (v: string) => v || '-' },
    { title: '采购价', dataIndex: 'purchasePrice', width: 100, render: formatYuan },
    { title: '销售价', dataIndex: 'salePrice', width: 100, render: formatYuan },
    { title: '最低价', dataIndex: 'minPrice', width: 100, render: formatYuan },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 130,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该产品？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="产品名称" style={{ width: 160 }} value={draft.name} onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))} onPressEnter={() => { setPage(1); setFilters((p) => ({ ...p, ...draft })); }} />
        <Input allowClear placeholder="产品条码" style={{ width: 160 }} value={draft.barCode} onChange={(e) => setDraft((p) => ({ ...p, barCode: e.target.value }))} onPressEnter={() => { setPage(1); setFilters((p) => ({ ...p, ...draft })); }} />
        <TreeSelect allowClear treeDefaultExpandAll placeholder="产品分类" style={{ width: 180 }} treeData={categoryTree} value={filters.categoryId} onChange={(v) => { setPage(1); setFilters((p) => ({ ...p, categoryId: v })); }} />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); setFilters((p) => ({ ...p, ...draft })); }}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增产品</Button>
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1200 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 个产品`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <Modal forceRender width={640} title={editing ? '编辑产品' : '新增产品'} open={open} onCancel={() => setOpen(false)} onOk={handleOk} confirmLoading={saving}>
        <Form form={form} layout="vertical">
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="name" label="产品名称" style={{ width: 280 }} rules={[{ required: true, message: '请输入产品名称' }, { max: 128, message: '最长 128 个字符' }]}>
              <Input placeholder="请输入产品名称" />
            </Form.Item>
            <Form.Item name="barCode" label="产品条码" style={{ width: 280 }} rules={[{ required: true, message: '请输入产品条码' }, { max: 64, message: '最长 64 个字符' }]}>
              <Input placeholder="条码需唯一" />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="categoryId" label="产品分类" style={{ width: 280 }} rules={[{ required: true, message: '请选择产品分类' }]}>
              <TreeSelect treeData={categoryTree} treeDefaultExpandAll placeholder="请选择分类" />
            </Form.Item>
            <Form.Item name="unitId" label="计量单位" style={{ width: 280 }} rules={[{ required: true, message: '请选择计量单位' }]}>
              <Select placeholder="请选择单位" options={units.map((u) => ({ label: u.name, value: u.id }))} />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="purchasePrice" label="采购价（元）" style={{ width: 180 }}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="salePrice" label="销售价（元）" style={{ width: 180 }}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="minPrice" label="最低价（元）" style={{ width: 180 }}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="standard" label="规格" style={{ width: 180 }}>
              <Input maxLength={128} />
            </Form.Item>
            <Form.Item name="weight" label="重量" style={{ width: 180 }}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="expiryDay" label="保质期（天）" style={{ width: 180 }}>
              <InputNumber min={0} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} maxLength={500} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
