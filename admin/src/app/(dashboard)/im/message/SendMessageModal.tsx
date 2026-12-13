'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';

interface Props {
  open: boolean;
  mode: 'private' | 'group';
  targetId: number | null;
  targetLabel?: string;
  onCancel: () => void;
  onSuccess: () => void;
}

export const SendMessageModal: React.FC<Props> = ({
  open,
  mode,
  targetId,
  targetLabel,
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
      msgType: 1,
      content: '',
      extraJson: '',
    });
  }, [open, targetId, mode, form]);

  const handleOk = async () => {
    if (!targetId) {
      message.warning(mode === 'private' ? '请先选择对端用户' : '请先选择群组');
      return;
    }
    try {
      const values = await form.validateFields();
      let extra: Record<string, any> | undefined;
      if (values.extraJson?.trim()) {
        const parsed = JSON.parse(values.extraJson.trim());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          message.error('扩展字段必须为合法的 JSON 对象');
          return;
        }
        extra = parsed;
      }

      setSubmitting(true);
      if (mode === 'private') {
        await axiosInstance.post('/im/message/private/send', {
          toUserId: targetId,
          msgType: Number(values.msgType || 1),
          content: values.content.trim(),
          ...(extra ? { extra } : {}),
        });
      } else {
        await axiosInstance.post('/im/message/group/send', {
          groupId: targetId,
          msgType: Number(values.msgType || 1),
          content: values.content.trim(),
          ...(extra ? { extra } : {}),
        });
      }
      message.success('消息已发送（已自动经过敏感词过滤）');
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '发送消息失败');
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    mode === 'private'
      ? `发送单聊消息${targetLabel ? ` → ${targetLabel}` : ''}`
      : `发送群聊消息${targetLabel ? ` → ${targetLabel}` : ''}`;

  return (
    <Modal
      title={title}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="发送"
      cancelText="取消"
      width={520}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item name="msgType" label="消息类型" rules={[{ required: true }]}>
          <Select
            options={[
              { label: '文本消息', value: 1 },
              { label: '图片消息', value: 2 },
              { label: '文件消息', value: 3 },
              { label: '语音消息', value: 4 },
            ]}
          />
        </Form.Item>
        <Form.Item
          name="content"
          label="消息内容（发送时自动触发后端敏感词替换）"
          rules={[{ required: true, whitespace: true, message: '请输入消息内容' }]}
        >
          <Input.TextArea
            rows={4}
            maxLength={5000}
            showCount
            placeholder="输入消息内容，图片/文件/语音消息可填写资源 URL 或说明"
          />
        </Form.Item>
        <Form.Item
          name="extraJson"
          label="扩展 JSON（选填）"
          rules={[
            {
              validator: (_, val: string | undefined) => {
                if (!val || !val.trim()) return Promise.resolve();
                try {
                  const parsed = JSON.parse(val.trim());
                  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                    return Promise.reject(new Error('必须为 JSON 对象，如 {"size": 1024}'));
                  }
                  return Promise.resolve();
                } catch {
                  return Promise.reject(new Error('JSON 格式不正确'));
                }
              },
            },
          ]}
        >
          <Input.TextArea rows={2} placeholder='例如：{"fileName": "demo.pdf"}' />
        </Form.Item>
      </Form>
    </Modal>
  );
};
