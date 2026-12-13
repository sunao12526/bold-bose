'use client';

import React, { useEffect, useState } from 'react';
import { App, Button, Col, Form, Input, InputNumber, Modal, Row, Select, Space } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { AiImageRecord, IMAGE_SIZE_PRESETS, SimpleAiModel } from './types';

interface Props {
  open: boolean;
  imageModels: SimpleAiModel[];
  onCancel: () => void;
  onSuccess: (record: AiImageRecord) => void;
}

export const ImageDrawModal: React.FC<Props> = ({
  open,
  imageModels,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      width: 1024,
      height: 1024,
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const res = await axiosInstance.post<AiImageRecord>('/ai/image/draw', {
        modelId: values.modelId ?? null,
        prompt: values.prompt.trim(),
        width: values.width ?? 1024,
        height: values.height ?? 1024,
      });
      message.success('AI 绘图任务已完成');
      onSuccess(res.data);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '发起 AI 绘图失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="发起 AI 智能绘图（文生图）"
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="开始生成"
      cancelText="取消"
      width={600}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item name="modelId" label="绘图模型（选填）">
          <Select
            allowClear
            placeholder="默认自动选用启用绘图模型 (IMAGE)"
            options={imageModels.map((m) => ({ label: `${m.name} (${m.model})`, value: m.id }))}
          />
        </Form.Item>
        <Form.Item name="prompt" label="画面描述提示词 (Prompt)" rules={[{ required: true, message: '请输入绘图提示词' }]}>
          <Input.TextArea rows={4} placeholder="例如：清晨阳光洒在现代玻璃温室药草园，电影感柔和光影，8K 细节..." maxLength={2000} />
        </Form.Item>
        <Form.Item label="快捷尺寸预设">
          <Space wrap>
            {IMAGE_SIZE_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                size="small"
                onClick={() => form.setFieldsValue({ width: preset.width, height: preset.height })}
              >
                {preset.label}
              </Button>
            ))}
          </Space>
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="width" label="图片宽度 (256~2048)" rules={[{ required: true }]}>
              <InputNumber min={256} max={2048} step={64} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="height" label="图片高度 (256~2048)" rules={[{ required: true }]}>
              <InputNumber min={256} max={2048} step={64} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
