'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Radio, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  AI_PLATFORM_OPTIONS,
  AiApiKeyRecord,
  STATUS_OPTIONS,
} from './types';

interface Props {
  open: boolean;
  editing: AiApiKeyRecord | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export const ApiKeyModal: React.FC<Props> = ({
  open,
  editing,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        platform: editing.platform,
        url: editing.url ?? '',
        status: editing.status,
        apiKey: '',
      });
    } else {
      form.setFieldsValue({
        platform: 'OPENAI',
        status: 'ENABLE',
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload: Record<string, unknown> = {
        name: values.name.trim(),
        platform: values.platform,
        url: values.url?.trim() ? values.url.trim() : null,
        status: values.status,
      };
      if (values.apiKey?.trim()) {
        payload.apiKey = values.apiKey.trim();
      }
      if (editing) {
        await axiosInstance.put(`/ai/api-key/${editing.id}`, payload);
        message.success('API 密钥更新成功');
      } else {
        await axiosInstance.post('/ai/api-key', payload);
        message.success('API 密钥创建成功');
      }
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存 API 密钥失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑 API 密钥 (#${editing.id})` : '新增 API 密钥'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={540}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item
          name="name"
          label="密钥名称"
          rules={[{ required: true, message: '请输入密钥名称' }]}
        >
          <Input placeholder="例如：OpenAI 生产密钥 / DeepSeek 主账号" maxLength={100} />
        </Form.Item>
        <Form.Item
          name="platform"
          label="AI 平台"
          rules={[{ required: true, message: '请选择 AI 平台' }]}
        >
          <Select
            options={AI_PLATFORM_OPTIONS.map((p) => ({
              label: p.label,
              value: p.value,
            }))}
            placeholder="请选择平台"
          />
        </Form.Item>
        <Form.Item
          name="apiKey"
          label="API Key"
          rules={
            editing
              ? []
              : [{ required: true, message: '请输入 API Key（本地模拟可填 mock）' }]
          }
          extra={
            editing
              ? `当前后端脱敏值：${editing.apiKey}。留空则保持原密钥不变，输入新值将覆盖原密钥。`
              : '若平台选择 MOCK 用于联调测试，可填写 mock。'
          }
        >
          <Input.Password
            placeholder={editing ? '留空保持原密钥不变' : '请输入 sk-... 或 mock'}
            maxLength={500}
            autoComplete="new-password"
          />
        </Form.Item>
        <Form.Item name="url" label="自定义 API 地址（选填）">
          <Input
            placeholder="留空使用平台默认 Base URL，如 https://api.openai.com/v1"
            maxLength={500}
          />
        </Form.Item>
        <Form.Item name="status" label="状态" rules={[{ required: true }]}>
          <Radio.Group options={STATUS_OPTIONS} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
