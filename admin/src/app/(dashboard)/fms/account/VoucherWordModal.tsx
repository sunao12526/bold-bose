'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Switch } from 'antd';
import { axiosInstance } from '@/lib/axios';

interface Props {
  open: boolean;
  accountSetId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const VoucherWordModal: React.FC<Props> = ({ open, accountSetId, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      word: '',
      title: '',
      isDefault: false,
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
      await axiosInstance.post('/fms/voucher-word', {
        accountSetId,
        word: values.word.trim(),
        title: values.title.trim(),
        isDefault: Boolean(values.isDefault),
      });
      message.success('凭证字配置已新增');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '新增凭证字失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="新增凭证字"
      open={open}
      width={460}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={10}>
            <Form.Item
              name="word"
              label="凭证字"
              rules={[
                { required: true, message: '请输入凭证字' },
                { max: 16, message: '最多 16 个字符' },
              ]}
            >
              <Input placeholder="例如：记、收、付、转" />
            </Form.Item>
          </Col>
          <Col span={14}>
            <Form.Item
              name="title"
              label="打印标题"
              rules={[
                { required: true, message: '请输入打印标题' },
                { max: 64, message: '最多 64 个字符' },
              ]}
            >
              <Input placeholder="例如：记账凭证" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="isDefault" label="设为默认凭证字" valuePropName="checked">
          <Switch checkedChildren="是" unCheckedChildren="否" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
