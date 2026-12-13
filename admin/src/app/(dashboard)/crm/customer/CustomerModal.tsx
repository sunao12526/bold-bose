'use client';

import React, { useEffect, useState } from 'react';
import { DatePicker, Form, Input, InputNumber, Modal, Select, Space, message } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { LEVEL_OPTIONS, SOURCE_OPTIONS, cleanPayload } from './shared';

interface Props {
  open: boolean;
  record: any | null;
  /** 在公海页新增时，客户直接进入公海（ownerUserId=null） */
  createInPool?: boolean;
  onClose: () => void;
  onSaved: () => void;
}

/** 客户新增/编辑弹窗：POST /crm/customer、PUT /crm/customer/:id */
export const CustomerModal: React.FC<Props> = ({ open, record, createInPool, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (record) {
      form.setFieldsValue({
        ...record,
        contactNextTime: record.contactNextTime ? dayjs(record.contactNextTime) : null,
      });
    }
  }, [open, record, form]);

  const handleSubmit = async (values: any) => {
    const payload: any = cleanPayload({
      ...values,
      contactNextTime: values.contactNextTime ? values.contactNextTime.toISOString() : null,
    });
    if (record) {
      // 编辑时不改变归属（避免误把客户移入公海）
      delete payload.ownerUserId;
    } else if (createInPool) {
      payload.ownerUserId = null;
    } else if (payload.ownerUserId == null) {
      delete payload.ownerUserId; // 未填写则后端默认为当前用户
    }
    setSaving(true);
    try {
      if (record) await axiosInstance.put(`/crm/customer/${record.id}`, payload);
      else await axiosInstance.post('/crm/customer', payload);
      message.success(record ? '客户已更新' : '客户已创建');
      onClose();
      onSaved();
    } catch (err: any) {
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const half = { style: { width: 300 } };

  return (
    <Modal forceRender title={record ? '编辑客户' : createInPool ? '新增公海客户' : '新增客户'} open={open}
      width={680} confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()}>
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item name="name" label="客户名称" rules={[{ required: true, message: '请输入客户名称' }, { max: 128, message: '最多 128 个字符' }]}>
          <Input placeholder="请输入客户名称" />
        </Form.Item>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="mobile" label="手机" {...half}><Input placeholder="手机号" /></Form.Item>
          <Form.Item name="telephone" label="电话" {...half}><Input placeholder="座机/电话" /></Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="email" label="邮箱" {...half}><Input placeholder="邮箱" /></Form.Item>
          <Form.Item name="website" label="网址" {...half}><Input placeholder="官网地址" /></Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="wechat" label="微信" {...half}><Input placeholder="微信号" /></Form.Item>
          <Form.Item name="qq" label="QQ" {...half}><Input placeholder="QQ 号" /></Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="level" label="客户级别" {...half}>
            <Select allowClear placeholder="请选择" options={LEVEL_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
          </Form.Item>
          <Form.Item name="source" label="客户来源" {...half}>
            <Select allowClear placeholder="请选择" options={SOURCE_OPTIONS} />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="contactNextTime" label="下次联系时间" {...half}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          {!record && !createInPool && (
            <Form.Item name="ownerUserId" label="负责人用户 ID" extra="不填则默认为当前登录用户" {...half}>
              <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="可选" />
            </Form.Item>
          )}
        </Space>
        <Form.Item name="detailAddress" label="详细地址"><Input placeholder="请输入详细地址" /></Form.Item>
        <Form.Item name="remark" label="备注"><Input.TextArea rows={3} maxLength={500} showCount /></Form.Item>
      </Form>
    </Modal>
  );
};
