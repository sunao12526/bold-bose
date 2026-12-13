'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, InputNumber, Modal, Radio } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { formatUserLabel, ImGroupMemberRecord, SimpleUser } from './types';

interface Props {
  open: boolean;
  groupId: number | null;
  member: ImGroupMemberRecord | null;
  userMap: Map<number, SimpleUser>;
  onCancel: () => void;
  onSuccess: () => void;
}

export const MuteMemberModal: React.FC<Props> = ({
  open,
  groupId,
  member,
  userMap,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const mode = Form.useWatch('mode', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      mode: 'timed',
      minutes: 30,
    });
  }, [open, member, form]);

  const handleOk = async () => {
    if (!groupId || !member) return;
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload: { userId: number; muted: boolean; minutes?: number } = {
        userId: member.userId,
        muted: true,
      };
      if (values.mode === 'timed' && values.minutes) {
        payload.minutes = Number(values.minutes);
      }
      await axiosInstance.put(`/im/group/${groupId}/mute-member`, payload);
      message.success(
        payload.minutes ? `已禁言该成员 ${payload.minutes} 分钟` : '已永久禁言该成员',
      );
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '禁言群成员失败');
    } finally {
      setSubmitting(false);
    }
  };

  const title = member
    ? `禁言成员 - ${formatUserLabel(member.userId, userMap)}`
    : '禁言群成员';

  return (
    <Modal
      title={title}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="确认禁言"
      cancelText="取消"
      width={440}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item name="mode" label="禁言方式" rules={[{ required: true }]}>
          <Radio.Group
            options={[
              { label: '按时长禁言', value: 'timed' },
              { label: '永久禁言（手动解除）', value: 'forever' },
            ]}
          />
        </Form.Item>
        {mode !== 'forever' && (
          <Form.Item
            name="minutes"
            label="禁言时长（分钟）"
            rules={[{ required: true, message: '请输入禁言分钟数' }]}
          >
            <InputNumber
              min={1}
              max={43200}
              precision={0}
              style={{ width: '100%' }}
              addonAfter="分钟"
            />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
