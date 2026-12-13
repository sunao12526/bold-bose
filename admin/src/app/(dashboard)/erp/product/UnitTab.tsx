'use client';

import React, { useState } from 'react';
import { App, Button, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import { ErpUnit, STATUS_OPTIONS } from './types';

interface Props {
  units: ErpUnit[];
  loading: boolean;
  reload: () => void;
}

export const UnitTab: React.FC<Props> = ({ units, loading, reload }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ErpUnit | null>(null);
  const [saving, setSaving] = useState(false);

  const openModal = (record?: ErpUnit) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(record ? { name: record.name, status: record.status } : { status: 'ENABLE' });
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      if (editing) await axiosInstance.put(`/erp/product-unit/${editing.id}`, values);
      else await axiosInstance.post('/erp/product-unit', values);
      message.success(editing ? '计量单位已更新' : '计量单位已创建');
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
      await axiosInstance.delete(`/erp/product-unit/${id}`);
      message.success('已删除');
      reload();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<ErpUnit> = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '单位名称', dataIndex: 'name' },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该计量单位？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增单位</Button>
        <Button icon={<ReloadOutlined />} onClick={reload}>刷新</Button>
      </Space>
      <Table rowKey="id" loading={loading} columns={columns} dataSource={units} pagination={{ pageSize: 20, showTotal: (t) => `共 ${t} 个单位` }} />
      <Modal
        forceRender
        title={editing ? '编辑计量单位' : '新增计量单位'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={handleOk}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="单位名称" rules={[{ required: true, message: '请输入单位名称' }, { max: 64, message: '最长 64 个字符' }]}>
            <Input placeholder="如：个、箱、千克" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
