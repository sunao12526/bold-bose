'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, InputNumber, Modal, Radio } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { ImConversationReadRecord } from './types';

interface Props {
  open: boolean;
  editing: ImConversationReadRecord | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export const MarkReadModal: React.FC<Props> = ({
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
        conversationType: editing.conversationType,
        targetId: editing.targetId,
        lastReadMsgId: editing.lastReadMsgId || 1,
      });
    } else {
      form.setFieldsValue({
        conversationType: 1,
        targetId: undefined,
        lastReadMsgId: 1,
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await axiosInstance.put('/im/conversation/read', {
        conversationType: Number(values.conversationType),
        targetId: Number(values.targetId),
        lastReadMsgId: Number(values.lastReadMsgId),
      });
      message.success('会话已读游标已更新');
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '更新已读游标失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? '更新会话已读游标' : '上报会话已读游标'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={440}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item name="conversationType" label="会话类型" rules={[{ required: true }]}>
          <Radio.Group
            disabled={Boolean(editing)}
            options={[
              { label: '单聊 (1)', value: 1 },
              { label: '群聊 (2)', value: 2 },
            ]}
          />
        </Form.Item>
        <Form.Item
          name="targetId"
          label="目标 ID（单聊填对端用户 ID，群聊填群组 ID）"
          rules={[{ required: true, message: '请输入目标 ID' }]}
        >
          <InputNumber min={1} precision={0} disabled={Boolean(editing)} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="lastReadMsgId"
          label="最后已读消息 ID"
          rules={[{ required: true, message: '请输入最后已读消息 ID（≥ 1）' }]}
        >
          <InputNumber min={1} precision={0} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
