'use client';

import React, { useEffect, useState } from 'react';
import { DatePicker, Form, Input, InputNumber, Modal, Select, Space, Switch, message } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { CustomerSelect, cleanPayload } from '../customer/shared';

export const SEX_OPTIONS = [
  { value: 1, label: '男' },
  { value: 2, label: '女' },
];

interface Props {
  open: boolean;
  record: any | null;
  onClose: () => void;
  onSaved: () => void;
}

/** 联系人新增/编辑弹窗：POST /crm/contact、PUT /crm/contact/:id */
export const ContactModal: React.FC<Props> = ({ open, record, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (record) {
      form.setFieldsValue({
        ...record,
        master: Boolean(record.master),
        contactNextTime: record.contactNextTime ? dayjs(record.contactNextTime) : null,
      });
    } else {
      form.setFieldsValue({ master: false });
    }
  }, [open, record, form]);

  const handleSubmit = async (values: any) => {
    const payload: any = cleanPayload({
      ...values,
      master: Boolean(values.master),
      contactNextTime: values.contactNextTime ? values.contactNextTime.toISOString() : null,
    });
    // ownerUserId 后端为 optional() 非 nullable，null 会被 coerce 为 0
    if (payload.ownerUserId == null) delete payload.ownerUserId;

    setSaving(true);
    try {
      if (record) await axiosInstance.put(`/crm/contact/${record.id}`, payload);
      else await axiosInstance.post('/crm/contact', payload);
      message.success(record ? '联系人已更新' : '联系人已创建');
      onClose();
      onSaved();
    } catch (err: any) {
      message.error(err?.message || '保存联系人失败');
    } finally {
      setSaving(false);
    }
  };

  const half = { style: { width: 300 } };

  return (
    <Modal
      forceRender
      title={record ? '编辑联系人' : '新增联系人'}
      open={open}
      width={680}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={() => form.submit()}
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item
            name="name"
            label="联系人姓名"
            rules={[
              { required: true, message: '请输入联系人姓名' },
              { max: 100, message: '最多 100 个字符' },
            ]}
            {...half}
          >
            <Input placeholder="请输入联系人姓名" />
          </Form.Item>
          <Form.Item name="customerId" label="关联客户" {...half}>
            <CustomerSelect placeholder="请选择关联客户（可搜索）" />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="mobile" label="手机" {...half}>
            <Input placeholder="请输入手机号" />
          </Form.Item>
          <Form.Item name="telephone" label="座机/电话" {...half}>
            <Input placeholder="请输入座机/电话" />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="post" label="职位" {...half}>
            <Input placeholder="例如：采购总监" maxLength={64} />
          </Form.Item>
          <Form.Item name="sex" label="性别" {...half}>
            <Select allowClear placeholder="请选择性别" options={SEX_OPTIONS} />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="email" label="邮箱" {...half}>
            <Input placeholder="请输入邮箱" />
          </Form.Item>
          <Form.Item name="wechat" label="微信" {...half}>
            <Input placeholder="请输入微信号" />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="qq" label="QQ" {...half}>
            <Input placeholder="请输入 QQ 号" />
          </Form.Item>
          <Form.Item name="contactNextTime" label="下次联系时间" {...half}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="master" label="是否首要联系人" valuePropName="checked" {...half}>
            <Switch checkedChildren="是" unCheckedChildren="否" />
          </Form.Item>
          <Form.Item name="ownerUserId" label="负责人用户 ID" extra="不填默认为当前用户" {...half}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="可选" />
          </Form.Item>
        </Space>
        <Form.Item name="detailAddress" label="详细地址">
          <Input placeholder="请输入详细地址" maxLength={255} />
        </Form.Item>
        <Form.Item name="remark" label="备注">
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="请输入备注信息" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
