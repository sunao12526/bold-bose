'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Radio } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { ImSensitiveWordRecord } from './types';

interface Props {
  open: boolean;
  editing: ImSensitiveWordRecord | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export const SensitiveWordModal: React.FC<Props> = ({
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
        word: editing.word,
        replaceTo: editing.replaceTo,
        status: editing.status,
      });
    } else {
      form.setFieldsValue({
        word: '',
        replaceTo: '***',
        status: 'ENABLE',
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = {
        word: values.word.trim(),
        replaceTo: values.replaceTo?.trim() || '***',
        status: values.status,
      };
      if (editing) {
        await axiosInstance.put(`/im/sensitive-word/${editing.id}`, payload);
        message.success('敏感词更新成功');
      } else {
        await axiosInstance.post('/im/sensitive-word', payload);
        message.success('敏感词创建成功');
      }
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存敏感词失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑敏感词 (#${editing.id})` : '新增敏感词'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={460}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item
          name="word"
          label="敏感词内容"
          rules={[{ required: true, whitespace: true, message: '请输入敏感词' }]}
        >
          <Input placeholder="输入需要拦截或替换的敏感词" maxLength={100} />
        </Form.Item>
        <Form.Item name="replaceTo" label="替换为（默认 ***）">
          <Input placeholder="***" maxLength={32} />
        </Form.Item>
        <Form.Item name="status" label="启用状态" rules={[{ required: true }]}>
          <Radio.Group
            options={[
              { label: '启用', value: 'ENABLE' },
              { label: '停用', value: 'DISABLE' },
            ]}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
