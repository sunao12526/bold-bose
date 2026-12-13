'use client';

import React, { useState } from 'react';
import { App, Button, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, IotDeviceGroup, fmtTime } from './types';

interface Props {
  groups: IotDeviceGroup[];
  loading: boolean;
  reload: () => void;
}

export const DeviceGroupTab: React.FC<Props> = ({ groups, loading, reload }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<IotDeviceGroup | null>(null);
  const [saving, setSaving] = useState(false);

  const openModal = (record?: IotDeviceGroup) => {
    setEditing(record || null);
    form.resetFields();
    form.setFieldsValue(
      record
        ? { name: record.name, status: record.status, description: record.description ?? '' }
        : { status: 'ENABLE', description: '' },
    );
    setOpen(true);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name.trim(),
        status: values.status || 'ENABLE',
        description: values.description?.trim() ? values.description.trim() : null,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/iot/device-group/${editing.id}`, payload);
      else await axiosInstance.post('/iot/device-group', payload);
      message.success(editing ? '设备分组已更新' : '设备分组已创建');
      setOpen(false);
      reload();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存设备分组失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/iot/device-group/${id}`);
      message.success('设备分组已删除');
      reload();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<IotDeviceGroup> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '分组名称', dataIndex: 'name', width: 220, render: (v: string) => <b>{v}</b> },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => <Tag color={s === 'ENABLE' ? 'green' : 'red'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, render: (v: string) => v || '-' },
    { title: '创建时间', dataIndex: 'createdAt', width: 170, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该设备分组？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增分组</Button>
        <Button icon={<ReloadOutlined />} onClick={reload}>刷新</Button>
      </Space>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={groups}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <Modal
        forceRender
        title={editing ? '编辑设备分组' : '新增设备分组'}
        open={open}
        confirmLoading={saving}
        onCancel={() => setOpen(false)}
        onOk={handleOk}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="分组名称" rules={[{ required: true, message: '请输入分组名称' }, { max: 100, message: '最多 100 个字符' }]}>
            <Input placeholder="例如：A栋一楼车间" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={COMMON_STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item name="description" label="分组说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="可选填写分组用途说明" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
