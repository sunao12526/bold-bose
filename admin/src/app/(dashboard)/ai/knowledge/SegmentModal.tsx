'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Radio, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { AiKnowledgeDocumentRecord, AiKnowledgeSegmentRecord } from './types';

interface Props {
  open: boolean;
  editing: AiKnowledgeSegmentRecord | null;
  knowledgeId?: number;
  defaultDocumentId?: number;
  documents: AiKnowledgeDocumentRecord[];
  onCancel: () => void;
  onSuccess: () => void;
}

export const SegmentModal: React.FC<Props> = ({
  open,
  editing,
  knowledgeId,
  defaultDocumentId,
  documents,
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
        documentId: editing.documentId,
        content: editing.content,
        status: editing.status,
      });
    } else {
      form.setFieldsValue({
        documentId: defaultDocumentId ?? documents[0]?.id,
        status: 'ENABLE',
      });
    }
  }, [open, editing, defaultDocumentId, documents, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      if (editing) {
        await axiosInstance.put(`/ai/knowledge/segment/${editing.id}`, {
          content: values.content.trim(),
          status: values.status,
        });
        message.success('分段更新成功');
      } else {
        if (!knowledgeId) {
          message.warning('请先选择知识库');
          return;
        }
        await axiosInstance.post('/ai/knowledge/segment', {
          knowledgeId,
          documentId: values.documentId,
          content: values.content.trim(),
        });
        message.success('分段创建成功');
      }
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存分段失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑知识分段 (#${editing.id})` : '新增知识分段'}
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
        {!editing && (
          <Form.Item name="documentId" label="所属文档" rules={[{ required: true, message: '请选择所属文档' }]}>
            <Select
              placeholder="请选择归属文档"
              options={documents.map((d) => ({ label: `${d.name} (#${d.id})`, value: d.id }))}
            />
          </Form.Item>
        )}
        <Form.Item name="content" label="分段文本内容" rules={[{ required: true, message: '请输入分段内容' }]}>
          <Input.TextArea rows={7} placeholder="请输入需要被知识库检索召回的文本片段..." />
        </Form.Item>
        {editing && (
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Radio.Group options={[{ label: '启用', value: 'ENABLE' }, { label: '停用', value: 'DISABLE' }]} />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
