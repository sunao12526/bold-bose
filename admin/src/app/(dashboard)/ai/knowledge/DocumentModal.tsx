'use client';

import React, { useEffect, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { AiKnowledgeDocumentRecord } from './types';

interface Props {
  open: boolean;
  knowledgeId?: number;
  onCancel: () => void;
  onSuccess: () => void;
}

export const DocumentModal: React.FC<Props> = ({
  open,
  knowledgeId,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ segmentMaxTokens: 500 });
  }, [open, form]);

  const handleBeforeUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!form.getFieldValue('name')) {
        form.setFieldsValue({ name: file.name });
      }
      form.setFieldsValue({ content: text });
      message.success(`已读取文件「${file.name}」文本内容`);
    };
    reader.readAsText(file);
    return false;
  };

  const handleOk = async () => {
    if (!knowledgeId) {
      message.warning('请先选择所属知识库');
      return;
    }
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const res = await axiosInstance.post<AiKnowledgeDocumentRecord>('/ai/knowledge/document', {
        knowledgeId,
        name: values.name.trim(),
        url: values.url?.trim() || null,
        content: values.content,
        segmentMaxTokens: values.segmentMaxTokens ?? 500,
      });
      const count = res.data?.segmentCount;
      message.success(
        typeof count === 'number'
          ? `文档已创建并自动切分为 ${count} 个分段`
          : '文档创建成功',
      );
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '上传文档失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="上传 / 录入知识库文档（自动切片）"
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="提交并切片"
      cancelText="取消"
      width={660}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item label="快速导入本地文本文件（可选）">
          <Upload beforeUpload={handleBeforeUpload} showUploadList={false} accept=".txt,.md,.csv,.json">
            <Button icon={<UploadOutlined />}>选择 .txt / .md / .csv / .json 文件读取</Button>
          </Upload>
        </Form.Item>
        <Form.Item name="name" label="文档名称" rules={[{ required: true, message: '请输入文档名称' }]}>
          <Input placeholder="如：售后退换货政策.md" maxLength={255} />
        </Form.Item>
        <Form.Item name="url" label="原文链接（选填）">
          <Input placeholder="https://..." maxLength={1000} />
        </Form.Item>
        <Form.Item
          name="segmentMaxTokens"
          label="单分段最大字符数 (100~4000)"
          rules={[{ required: true, message: '请输入分段长度' }]}
        >
          <InputNumber min={100} max={4000} step={50} style={{ width: 220 }} />
        </Form.Item>
        <Form.Item name="content" label="文档正文内容" rules={[{ required: true, message: '请输入文档正文内容' }]}>
          <Input.TextArea rows={8} placeholder="粘贴或导入需要切片检索的文档文本内容..." />
        </Form.Item>
      </Form>
    </Modal>
  );
};
