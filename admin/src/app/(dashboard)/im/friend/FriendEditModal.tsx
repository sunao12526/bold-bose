'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Switch } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { formatUserLabel, ImFriendRecord, SimpleUser } from './types';

interface Props {
  open: boolean;
  editing: ImFriendRecord | null;
  userMap: Map<number, SimpleUser>;
  onCancel: () => void;
  onSuccess: () => void;
}

export const FriendEditModal: React.FC<Props> = ({
  open,
  editing,
  userMap,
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
        remark: editing.remark ?? '',
        pinned: editing.pinned,
        muted: editing.muted,
        blocked: editing.blocked,
      });
    } else {
      form.setFieldsValue({
        remark: '',
        pinned: false,
        muted: false,
        blocked: false,
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    if (!editing) return;
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await axiosInstance.put('/im/friend/update', {
        friendUserId: editing.friendUserId,
        remark: values.remark?.trim() ? values.remark.trim() : null,
        pinned: Boolean(values.pinned),
        muted: Boolean(values.muted),
        blocked: Boolean(values.blocked),
      });
      message.success('好友设置已更新');
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '更新好友设置失败');
    } finally {
      setSubmitting(false);
    }
  };

  const title = editing
    ? `编辑好友设置 - ${formatUserLabel(editing.friendUserId, userMap)}`
    : '编辑好友设置';

  return (
    <Modal
      title={title}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={480}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item name="remark" label="好友备注名">
          <Input placeholder="输入好友备注名，留空则清除备注" maxLength={100} allowClear />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="pinned" label="置顶会话" valuePropName="checked">
              <Switch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="muted" label="消息免打扰" valuePropName="checked">
              <Switch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="blocked" label="拉黑该好友" valuePropName="checked">
              <Switch checkedChildren="已拉黑" unCheckedChildren="正常" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
