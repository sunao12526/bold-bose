'use client';

import React, { useMemo, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, TreeSelect } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import { ErpCategory, STATUS_OPTIONS, buildCategoryTree } from './types';

interface Props {
  categories: ErpCategory[];
  loading: boolean;
  reload: () => void;
}

export const CategoryTab: React.FC<Props> = ({ categories, loading, reload }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ErpCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  /** 上级分类下拉树（编辑时排除自身及其子孙，避免成环） */
  const treeData = useMemo(() => {
    const exclude = new Set<number>();
    if (editing) {
      exclude.add(editing.id);
      let changed = true;
      while (changed) {
        changed = false;
        categories.forEach((c) => {
          if (!exclude.has(c.id) && exclude.has(c.parentId)) {
            exclude.add(c.id);
            changed = true;
          }
        });
      }
    }
    const toNode = (c: ErpCategory): any => ({
      value: c.id,
      title: c.name,
      children: (c.children || []).filter((x) => !exclude.has(x.id)).map(toNode),
    });
    return [
      { value: 0, title: '顶级分类', children: tree.filter((c) => !exclude.has(c.id)).map(toNode) },
    ];
  }, [tree, categories, editing]);

  const openModal = (record?: ErpCategory, parentId = 0) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? { parentId: record.parentId, name: record.name, code: record.code, sort: record.sort, status: record.status }
        : { parentId, sort: 0, status: 'ENABLE' },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      if (editing) await axiosInstance.put(`/erp/product-category/${editing.id}`, values);
      else await axiosInstance.post('/erp/product-category', values);
      message.success(editing ? '产品分类已更新' : '产品分类已创建');
      setOpen(false);
      reload();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/erp/product-category/${id}`);
      message.success('已删除');
      reload();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<ErpCategory> = [
    { title: '分类名称', dataIndex: 'name' },
    { title: '分类编码', dataIndex: 'code', width: 160 },
    { title: '排序', dataIndex: 'sort', width: 80 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" onClick={() => openModal(undefined, r.id)}>新增下级</Button>
          <Button type="link" size="small" onClick={() => openModal(categories.find((c) => c.id === r.id))}>编辑</Button>
          <Popconfirm title="确认删除该分类？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增分类</Button>
        <Button icon={<ReloadOutlined />} onClick={reload}>刷新</Button>
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={tree}
        pagination={false}
        expandable={{ defaultExpandAllRows: true }}
        key={tree.length}
      />
      <Modal
        forceRender
        title={editing ? '编辑产品分类' : '新增产品分类'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={handleOk}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="parentId" label="上级分类">
            <TreeSelect treeData={treeData} treeDefaultExpandAll placeholder="请选择上级分类" />
          </Form.Item>
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }, { max: 100, message: '最长 100 个字符' }]}>
            <Input placeholder="请输入分类名称" />
          </Form.Item>
          <Form.Item name="code" label="分类编码" rules={[{ required: true, message: '请输入分类编码' }, { max: 64, message: '最长 64 个字符' }]}>
            <Input placeholder="请输入分类编码" />
          </Form.Item>
          <Form.Item name="sort" label="排序">
            <InputNumber precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
