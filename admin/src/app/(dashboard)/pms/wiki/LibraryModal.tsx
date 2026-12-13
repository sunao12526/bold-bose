'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Switch } from 'antd';
import { axiosInstance } from '@/lib/axios';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const LibraryModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ isPublic: false });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        name: v.name.trim(),
        description: v.description?.trim() ? v.description.trim() : null,
        isPublic: Boolean(v.isPublic),
      };
      setSaving(true);
      await axiosInstance.post('/pms/knowledge/library', payload);
      message.success('知识库空间创建成功');
      onSuccess();
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建知识库空间失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="新建知识库空间"
      open={open}
      forceRender
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={500}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="name"
          label="空间名称"
          rules={[
            { required: true, message: '请输入知识库空间名称' },
            { max: 100, message: '名称不超过 100 个字符' },
          ]}
        >
          <Input placeholder="例如 研发架构文档、产品需求规范" />
        </Form.Item>
        <Form.Item
          name="description"
          label="空间说明"
          rules={[{ max: 500, message: '说明不超过 500 个字符' }]}
        >
          <Input.TextArea rows={3} placeholder="简要说明该知识库存放的内容范围" />
        </Form.Item>
        <Form.Item name="isPublic" label="全员公开可见" valuePropName="checked">
          <Switch checkedChildren="公开" unCheckedChildren="内部" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
