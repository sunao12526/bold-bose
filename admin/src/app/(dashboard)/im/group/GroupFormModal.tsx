'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select, Switch } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { ImGroupRecord, SimpleUser } from './types';

interface Props {
  open: boolean;
  editing: ImGroupRecord | null;
  users: SimpleUser[];
  currentUserId?: number;
  onCancel: () => void;
  onSuccess: () => void;
}

export const GroupFormModal: React.FC<Props> = ({
  open,
  editing,
  users,
  currentUserId,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const memberOptions = useMemo(
    () =>
      users
        .filter((u) => u.id !== currentUserId)
        .map((u) => ({
          value: String(u.id),
          label: `${u.nickname || u.username} (${u.username} #${u.id})`,
        })),
    [users, currentUserId],
  );

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        avatar: editing.avatar ?? '',
        notice: editing.notice ?? '',
        mutedAll: editing.mutedAll,
      });
    } else {
      form.setFieldsValue({
        name: '',
        avatar: '',
        notice: '',
        maxMembers: 200,
        memberUserIds: [],
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      if (editing) {
        await axiosInstance.put(`/im/group/${editing.id}`, {
          name: values.name.trim(),
          avatar: values.avatar?.trim() ? values.avatar.trim() : null,
          notice: values.notice?.trim() ? values.notice.trim() : null,
          mutedAll: Boolean(values.mutedAll),
        });
        message.success('群组信息已更新');
      } else {
        const rawIds: string[] = Array.isArray(values.memberUserIds) ? values.memberUserIds : [];
        const memberUserIds = Array.from(
          new Set(rawIds.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0)),
        );
        await axiosInstance.post('/im/group', {
          name: values.name.trim(),
          avatar: values.avatar?.trim() ? values.avatar.trim() : null,
          notice: values.notice?.trim() ? values.notice.trim() : null,
          maxMembers: Number(values.maxMembers || 200),
          memberUserIds,
        });
        message.success('群组创建成功');
      }
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存群组失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑群组 (#${editing.id})` : '创建群聊'}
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
        <Row gutter={16}>
          <Col span={editing ? 16 : 14}>
            <Form.Item
              name="name"
              label="群名称"
              rules={[{ required: true, message: '请输入群名称' }]}
            >
              <Input placeholder="请输入群名称" maxLength={100} />
            </Form.Item>
          </Col>
          {editing ? (
            <Col span={8}>
              <Form.Item name="mutedAll" label="全员禁言" valuePropName="checked">
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
          ) : (
            <Col span={10}>
              <Form.Item
                name="maxMembers"
                label="最大成员数"
                rules={[{ required: true, message: '请输入最大成员数' }]}
              >
                <InputNumber min={2} max={2000} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          )}
        </Row>
        <Form.Item name="avatar" label="群头像 URL（选填）">
          <Input placeholder="https://..." maxLength={500} allowClear />
        </Form.Item>
        <Form.Item name="notice" label="群公告（选填）">
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="输入群公告内容" />
        </Form.Item>
        {!editing && (
          <Form.Item
            name="memberUserIds"
            label="初始群成员（选填，当前用户自动成为群主）"
            rules={[
              {
                validator: (_, val: string[] | undefined) => {
                  if (!val || val.length === 0) return Promise.resolve();
                  const invalid = val.find((item) => !/^[1-9]\d*$/.test(String(item).trim()));
                  return invalid
                    ? Promise.reject(new Error(`“${invalid}” 不是有效的正整数用户 ID`))
                    : Promise.resolve();
                },
              },
            ]}
          >
            <Select
              mode="tags"
              tokenSeparators={[',', '，', ' ']}
              placeholder="选择成员或直接输入用户 ID 回车添加"
              options={memberOptions}
              filterOption={(input, option) =>
                String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
