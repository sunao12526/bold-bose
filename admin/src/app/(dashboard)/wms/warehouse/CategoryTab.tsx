'use client';

import React, { useMemo, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import {
  CommonStatus,
  STATUS_OPTIONS,
  WmsItemCategory,
  WmsItemCategoryNode,
  buildCategoryTree,
  formatDateTime,
  getDescendantIds,
} from './types';

interface Props {
  categories: WmsItemCategory[];
  loading: boolean;
  reload: () => void;
}

export const CategoryTab: React.FC<Props> = ({ categories, loading, reload }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WmsItemCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const treeData = useMemo(() => buildCategoryTree(categories), [categories]);
  const nameMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const parentOptions = useMemo(() => {
    const blocked = editing ? getDescendantIds(categories, editing.id) : new Set<number>();
    return [
      { label: '顶级分类（无上级）', value: 0 },
      ...categories
        .filter((c) => !blocked.has(c.id))
        .map((c) => ({ label: `${c.name} (#${c.id})`, value: c.id })),
    ];
  }, [categories, editing]);

  const openModal = (record?: WmsItemCategory, defaultParentId = 0) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? {
            parentId: record.parentId ?? 0,
            name: record.name,
            sort: record.sort ?? 0,
            status: record.status,
          }
        : { parentId: defaultParentId, sort: 0, status: 'ENABLE' },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        parentId: Number(v.parentId ?? 0),
        name: v.name.trim(),
        sort: Number(v.sort ?? 0),
        status: v.status as CommonStatus,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/wms/item-category/${editing.id}`, payload);
      else await axiosInstance.post('/wms/item-category', payload);
      message.success(editing ? '物料分类已更新' : '物料分类已创建');
      setOpen(false);
      reload();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存分类失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/wms/item-category/${id}`);
      message.success('物料分类已删除');
      reload();
    } catch (err: any) {
      message.error(err?.message || '删除分类失败');
    }
  };

  const columns: ColumnsType<WmsItemCategoryNode> = [
    { title: '分类名称', dataIndex: 'name', width: 240 },
    { title: 'ID', dataIndex: 'id', width: 80 },
    {
      title: '上级分类',
      dataIndex: 'parentId',
      width: 150,
      render: (pid: number) => (pid ? nameMap.get(pid) || `#${pid}` : '顶级分类'),
    },
    { title: '排序', dataIndex: 'sort', width: 90 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: CommonStatus) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: formatDateTime },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" onClick={() => openModal(undefined, r.id)}>加子类</Button>
          <Button type="link" size="small" onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该物料分类？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Button icon={<ReloadOutlined />} onClick={reload}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增分类</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={treeData}
        pagination={false}
        scroll={{ x: 960 }}
        expandable={{ defaultExpandAllRows: true }}
      />

      <Modal forceRender title={editing ? '编辑物料分类' : '新增物料分类'} open={open} onCancel={() => setOpen(false)} onOk={handleOk} confirmLoading={saving}>
        <Form form={form} layout="vertical">
          <Form.Item name="parentId" label="上级分类" rules={[{ required: true, message: '请选择上级分类' }]}>
            <Select showSearch optionFilterProp="label" options={parentOptions} />
          </Form.Item>
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }, { max: 100, message: '最长 100 个字符' }]}>
            <Input placeholder="请输入分类名称" />
          </Form.Item>
          <Form.Item name="sort" label="显示排序" rules={[{ required: true, message: '请输入排序值' }]}>
            <InputNumber precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
