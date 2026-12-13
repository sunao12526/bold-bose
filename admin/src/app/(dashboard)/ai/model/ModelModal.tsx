'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Radio, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  AI_PLATFORM_OPTIONS,
  AiModelRecord,
  MODEL_TYPE_OPTIONS,
  STATUS_OPTIONS,
  SimpleAiApiKey,
} from './types';

interface Props {
  open: boolean;
  editing: AiModelRecord | null;
  apiKeys: SimpleAiApiKey[];
  onCancel: () => void;
  onSuccess: () => void;
}

export const ModelModal: React.FC<Props> = ({
  open,
  editing,
  apiKeys,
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
        keyId: editing.keyId,
        name: editing.name,
        model: editing.model,
        platform: editing.platform,
        type: editing.type,
        sort: editing.sort,
        status: editing.status,
        temperature: editing.temperature ?? undefined,
        maxTokens: editing.maxTokens ?? undefined,
        maxContexts: editing.maxContexts,
      });
    } else {
      form.setFieldsValue({
        type: 1,
        sort: 0,
        status: 'ENABLE',
        maxContexts: 10,
        platform: 'OPENAI',
      });
    }
  }, [open, editing, form]);

  const handleKeyChange = (keyId: number) => {
    const matched = apiKeys.find((k) => k.id === keyId);
    if (matched) {
      form.setFieldsValue({ platform: matched.platform });
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = {
        keyId: values.keyId,
        name: values.name.trim(),
        model: values.model.trim(),
        platform: values.platform,
        type: values.type,
        sort: values.sort ?? 0,
        status: values.status,
        temperature: values.temperature ?? null,
        maxTokens: values.maxTokens ?? null,
        maxContexts: values.maxContexts ?? 10,
      };
      if (editing) {
        await axiosInstance.put(`/ai/model/${editing.id}`, payload);
        message.success('AI 模型配置更新成功');
      } else {
        await axiosInstance.post('/ai/model', payload);
        message.success('AI 模型配置创建成功');
      }
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存 AI 模型配置失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑 AI 模型 (#${editing.id})` : '新增 AI 模型'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={620}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="keyId" label="关联 API 密钥" rules={[{ required: true, message: '请选择 API 密钥' }]}>
              <Select
                placeholder="请选择启用的 API 密钥"
                onChange={handleKeyChange}
                options={apiKeys.map((k) => ({
                  label: `${k.name} (${k.platform})`,
                  value: k.id,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="platform" label="所属平台" rules={[{ required: true, message: '请选择平台' }]}>
              <Select options={AI_PLATFORM_OPTIONS.map((p) => ({ label: p.label, value: p.value }))} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="模型展示名称" rules={[{ required: true, message: '请输入名称' }]}>
              <Input placeholder="如：GPT-4o / DeepSeek Chat" maxLength={100} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="model" label="模型标识 (model)" rules={[{ required: true, message: '请输入模型标识' }]}>
              <Input placeholder="如：gpt-4o / deepseek-chat" maxLength={100} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="type" label="模型类型" rules={[{ required: true }]}>
              <Select options={MODEL_TYPE_OPTIONS.map((t) => ({ label: t.label, value: t.value }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="status" label="状态" rules={[{ required: true }]}>
              <Radio.Group options={STATUS_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name="temperature" label="温度 (0~2)">
              <InputNumber min={0} max={2} step={0.1} style={{ width: '100%' }} placeholder="默认" />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="maxTokens" label="最大 Token">
              <InputNumber min={1} max={200000} style={{ width: '100%' }} placeholder="默认" />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="maxContexts" label="上下文轮数">
              <InputNumber min={0} max={50} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="sort" label="排序值">
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
