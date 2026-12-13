'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  OFFICIAL_DOC_DIRECTION_OPTIONS,
  OFFICIAL_DOC_URGENCY_OPTIONS,
} from './types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const OfficialDocModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      docNo: '',
      direction: 1,
      urgency: 1,
      title: '',
      content: '',
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload: Record<string, any> = {
        direction: Number(values.direction ?? 1),
        urgency: Number(values.urgency ?? 1),
        title: values.title.trim(),
        content: values.content.trim(),
      };
      if (values.docNo && values.docNo.trim()) {
        payload.docNo = values.docNo.trim();
      }
      setSaving(true);
      await axiosInstance.post('/oa/official-doc', payload);
      message.success('公文拟稿创建成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '拟稿创建公文失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="拟稿收/发公文"
      open={open}
      width={660}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="direction" label="收发方向" rules={[{ required: true }]}>
              <Select
                options={OFFICIAL_DOC_DIRECTION_OPTIONS.map(({ value, label }) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="urgency" label="缓急程度" rules={[{ required: true }]}>
              <Select
                options={OFFICIAL_DOC_URGENCY_OPTIONS.map(({ value, label }) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="docNo" label="公文字号（选填）" rules={[{ max: 64 }]}>
              <Input placeholder="留空自动生成 GW 字号" maxLength={64} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="title"
          label="公文标题"
          rules={[
            { required: true, message: '请输入公文标题' },
            { max: 200, message: '最多 200 个字符' },
          ]}
        >
          <Input placeholder="例如：关于加强年度信息安全管理的通知" maxLength={200} showCount />
        </Form.Item>
        <Form.Item
          name="content"
          label="公文正文"
          rules={[{ required: true, message: '请输入公文正文内容' }]}
        >
          <Input.TextArea rows={7} placeholder="请输入正式公文正文内容..." showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
};
