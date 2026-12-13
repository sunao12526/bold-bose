'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Form, Modal, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SimpleUser } from './types';

interface Props {
  open: boolean;
  groupId: number | null;
  groupName?: string;
  users: SimpleUser[];
  existingMemberIds: number[];
  onCancel: () => void;
  onSuccess: () => void;
}

export const InviteMemberModal: React.FC<Props> = ({
  open,
  groupId,
  groupName,
  users,
  existingMemberIds,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const options = useMemo(() => {
    const existingSet = new Set(existingMemberIds);
    return users
      .filter((u) => !existingSet.has(u.id))
      .map((u) => ({
        value: String(u.id),
        label: `${u.nickname || u.username} (${u.username} #${u.id})`,
      }));
  }, [users, existingMemberIds]);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ userIds: [] });
  }, [open, form]);

  const handleOk = async () => {
    if (!groupId) return;
    try {
      const values = await form.validateFields();
      const userIds = Array.from(
        new Set<number>(
          (values.userIds as string[])
            .map((v) => Number(String(v).trim()))
            .filter((n) => Number.isInteger(n) && n > 0),
        ),
      );
      if (userIds.length === 0) {
        message.warning('请至少选择或输入 1 位成员');
        return;
      }
      setSubmitting(true);
      await axiosInstance.post(`/im/group/${groupId}/invite`, { userIds });
      message.success(`已邀请 ${userIds.length} 位成员加入群聊`);
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '邀请群成员失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={groupName ? `邀请成员加入「${groupName}」` : '邀请群成员'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="确认邀请"
      cancelText="取消"
      width={480}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item
          name="userIds"
          label="待邀请用户"
          rules={[
            { required: true, message: '请至少选择或输入 1 位成员' },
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
            placeholder="从列表选择用户，或直接输入用户 ID 回车添加"
            options={options}
            filterOption={(input, option) =>
              String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
