'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Radio, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  AiWriteRecord,
  SimpleAiModel,
  WRITE_FORMAT_OPTIONS,
  WRITE_LANGUAGE_OPTIONS,
  WRITE_LENGTH_OPTIONS,
  WRITE_TONE_OPTIONS,
  WRITE_TYPE_OPTIONS,
} from './types';

interface Props {
  open: boolean;
  chatModels: SimpleAiModel[];
  onCancel: () => void;
  onSuccess: (record: AiWriteRecord) => void;
}

export const WriteGenerateModal: React.FC<Props> = ({
  open,
  chatModels,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const writeType = Form.useWatch('type', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      type: 1,
      length: 3,
      format: 1,
      tone: 1,
      language: 1,
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const res = await axiosInstance.post<AiWriteRecord>('/ai/write/generate', {
        type: values.type,
        modelId: values.modelId ?? null,
        prompt: values.prompt.trim(),
        originalContent: values.originalContent?.trim() || null,
        length: values.length,
        format: values.format,
        tone: values.tone,
        language: values.language,
      });
      message.success('AI 写作文案已生成');
      onSuccess(res.data);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '生成写作文案失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="发起 AI 智能写作"
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="立即生成"
      cancelText="取消"
      width={660}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="type" label="写作模式" rules={[{ required: true }]}>
              <Radio.Group options={WRITE_TYPE_OPTIONS} optionType="button" buttonStyle="solid" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="modelId" label="对话模型（选填）">
              <Select
                allowClear
                placeholder="默认自动选用启用对话模型"
                options={chatModels.map((m) => ({ label: `${m.name} (${m.model})`, value: m.id }))}
              />
            </Form.Item>
          </Col>
        </Row>
        {writeType === 2 && (
          <Form.Item name="originalContent" label="原文内容（回复场景参考）">
            <Input.TextArea rows={3} placeholder="粘贴客户咨询、邮件或评论原文..." maxLength={10000} />
          </Form.Item>
        )}
        <Form.Item name="prompt" label="写作提示词 / 要求" rules={[{ required: true, message: '请输入写作要求' }]}>
          <Input.TextArea rows={4} placeholder="描述主题、核心要点、受众群体或回复策略..." maxLength={10000} />
        </Form.Item>
        <Row gutter={12}>
          <Col span={6}>
            <Form.Item name="length" label="篇幅">
              <Select options={WRITE_LENGTH_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="format" label="格式">
              <Select options={WRITE_FORMAT_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="tone" label="语气">
              <Select options={WRITE_TONE_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="language" label="语言">
              <Select options={WRITE_LANGUAGE_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
