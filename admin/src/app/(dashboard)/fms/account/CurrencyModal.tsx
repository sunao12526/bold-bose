'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Switch } from 'antd';
import { axiosInstance } from '@/lib/axios';

interface Props {
  open: boolean;
  accountSetId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const CurrencyModal: React.FC<Props> = ({ open, accountSetId, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      code: '',
      name: '',
      exchangeRate: 1,
      isBase: false,
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (!accountSetId) {
        message.warning('请先选择财务账套');
        return;
      }
      setSaving(true);
      await axiosInstance.post('/fms/currency', {
        accountSetId,
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        exchangeRate: Number(values.exchangeRate || 1),
        isBase: Boolean(values.isBase),
      });
      message.success('币别已新增');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '新增币别失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="新增账套币别"
      open={open}
      width={480}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={10}>
            <Form.Item
              name="code"
              label="币别编码"
              rules={[
                { required: true, message: '请输入币别编码' },
                { max: 16, message: '最多 16 个字符' },
              ]}
            >
              <Input placeholder="例如：USD" />
            </Form.Item>
          </Col>
          <Col span={14}>
            <Form.Item
              name="name"
              label="币别名称"
              rules={[
                { required: true, message: '请输入币别名称' },
                { max: 64, message: '最多 64 个字符' },
              ]}
            >
              <Input placeholder="例如：美元" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name="exchangeRate"
              label="折算汇率"
              rules={[
                { required: true, message: '请输入汇率' },
                { type: 'number', min: 0.000001, message: '汇率必须大于 0' },
              ]}
            >
              <InputNumber min={0.000001} step={0.01} precision={4} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item name="isBase" label="设为本位币" valuePropName="checked">
              <Switch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
