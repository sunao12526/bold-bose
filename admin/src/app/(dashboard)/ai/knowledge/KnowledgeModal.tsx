'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Radio, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { AiKnowledgeRecord, SimpleAiModel } from './types';

interface Props {
  open: boolean;
  editing: AiKnowledgeRecord | null;
  embeddingModels: SimpleAiModel[];
  onCancel: () => void;
  onSuccess: () => void;
}

export const KnowledgeModal: React.FC<Props> = ({
  open,
  editing,
  embeddingModels,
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
        description: editing.description ?? '',
        embeddingModelId: editing.embeddingModelId ?? undefined,
        topK: editing.topK,
        similarityThreshold: editing.similarityThreshold,
        status: editing.status,
      });
    } else {
      form.setFieldsValue({
        topK: 3,
        similarityThreshold: 0.1,
        status: 'ENABLE',
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || null,
        embeddingModelId: values.embeddingModelId ?? null,
        topK: values.topK ?? 3,
        similarityThreshold: values.similarityThreshold ?? 0.1,
        status: values.status,
      };
      if (editing) {
        await axiosInstance.put(`/ai/knowledge/${editing.id}`, payload);
        message.success('知识库更新成功');
      } else {
        await axiosInstance.post('/ai/knowledge', payload);
        message.success('知识库创建成功');
      }
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存知识库失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑知识库 (#${editing.id})` : '新建知识库'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={560}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item name="name" label="知识库名称" rules={[{ required: true, message: '请输入知识库名称' }]}>
          <Input placeholder="如：产品手册知识库 / 客服 FAQ 库" maxLength={128} />
        </Form.Item>
        <Form.Item name="description" label="知识库描述">
          <Input.TextArea rows={3} placeholder="描述知识库收录的文档领域和用途" maxLength={1000} />
        </Form.Item>
        <Form.Item name="embeddingModelId" label="向量化模型（选填）">
          <Select
            allowClear
            placeholder="可选已启用的向量模型 (EMBEDDING)"
            options={embeddingModels.map((m) => ({
              label: `${m.name} (${m.model})`,
              value: m.id,
            }))}
          />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="topK" label="默认召回数量 (TopK, 1~20)" rules={[{ required: true }]}>
              <InputNumber min={1} max={20} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="similarityThreshold" label="相似度阈值 (0~1)" rules={[{ required: true }]}>
              <InputNumber min={0} max={1} step={0.05} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="status" label="状态" rules={[{ required: true }]}>
          <Radio.Group options={[{ label: '启用', value: 'ENABLE' }, { label: '停用', value: 'DISABLE' }]} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
