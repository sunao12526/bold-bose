'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Form, Input, InputNumber, Modal, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SimpleUser } from './types';

interface Props {
  open: boolean;
  users: SimpleUser[];
  currentUserId?: number;
  onCancel: () => void;
  onSuccess: () => void;
}

export const FriendRequestModal: React.FC<Props> = ({
  open,
  users,
  currentUserId,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (!open) return;
    setSearchText('');
    form.resetFields();
    form.setFieldsValue({
      toUserId: undefined,
      message: '你好，请求添加您为好友',
    });
  }, [open, form]);

  const userOptions = useMemo(() => {
    const list = users
      .filter((u) => u.id !== currentUserId)
      .map((u) => ({
        value: u.id,
        label: `${u.nickname || u.username} (${u.username} #${u.id})`,
      }));
    const trimmed = searchText.trim();
    if (/^\d+$/.test(trimmed)) {
      const id = Number(trimmed);
      if (id > 0 && id !== currentUserId && !list.some((o) => o.value === id)) {
        list.unshift({ value: id, label: `直接指定用户 ID: #${id}` });
      }
    }
    return list;
  }, [users, currentUserId, searchText]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await axiosInstance.post('/im/friend-request', {
        toUserId: Number(values.toUserId),
        ...(values.message?.trim() ? { message: values.message.trim() } : {}),
      });
      message.success('好友申请已发送');
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '发起好友申请失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="发起好友申请"
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="发送申请"
      cancelText="取消"
      width={480}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item
          name="toUserId"
          label="目标用户"
          rules={[{ required: true, message: '请选择或输入目标用户 ID' }]}
        >
          {users.length > 0 ? (
            <Select
              showSearch
              allowClear
              placeholder="搜索用户姓名/账号，或直接输入用户 ID"
              options={userOptions}
              onSearch={setSearchText}
              filterOption={(input, option) =>
                String(option?.label ?? '')
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
            />
          ) : (
            <InputNumber
              min={1}
              precision={0}
              style={{ width: '100%' }}
              placeholder="请输入目标用户 ID"
            />
          )}
        </Form.Item>
        <Form.Item name="message" label="验证附言（选填）">
          <Input.TextArea
            rows={3}
            maxLength={255}
            showCount
            placeholder="请输入好友验证消息（最多 255 字）"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
