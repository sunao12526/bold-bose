'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, InputNumber, Modal, Select, Typography, message } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { BpmTaskItem, SimpleUserItem, TaskAuditAction } from './types';

interface AuditModalProps {
  task: BpmTaskItem | null;
  action: TaskAuditAction | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const TaskAuditModal: React.FC<AuditModalProps> = ({ task, action, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!task || !action) return;
    form.resetFields();
    form.setFieldsValue({ reason: action === 'approve' ? '同意' : '' });
  }, [task, action, form]);

  const handleOk = async () => {
    if (!task || !action) return;
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const endpoint = action === 'approve' ? `/bpm/task/${task.id}/approve` : `/bpm/task/${task.id}/reject`;
      await axiosInstance.put(endpoint, { reason: values.reason?.trim() || '' });
      message.success(action === 'approve' ? '任务审批通过' : '任务已驳回');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '审批操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  const isApprove = action === 'approve';

  return (
    <Modal
      forceRender
      title={isApprove ? `审批通过：${task?.nodeName || ''}` : `审批驳回：${task?.nodeName || ''}`}
      open={Boolean(task && action)}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={isApprove ? '确认通过' : '确认驳回'}
      okButtonProps={{ danger: !isApprove }}
      width={480}
    >
      <Form form={form} layout="vertical">
        <div style={{ marginBottom: 12, color: '#595959', fontSize: 13 }}>
          流程实例：{task?.processInstance?.name || `#${task?.processInstanceId}`}
        </div>
        <Form.Item
          name="reason"
          label="审批意见"
          rules={isApprove ? [{ max: 500 }] : [{ required: true, message: '请填写驳回原因' }, { max: 500 }]}
        >
          <Input.TextArea rows={3} placeholder={isApprove ? '可选：输入审批意见' : '请输入驳回理由'} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

interface TransferModalProps {
  task: BpmTaskItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const TaskTransferModal: React.FC<TransferModalProps> = ({ task, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [users, setUsers] = useState<SimpleUserItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!task) return;
    form.resetFields();
    form.setFieldsValue({ reason: '' });
    axiosInstance
      .get<{ items: SimpleUserItem[] }>('/system/user', { params: { page: 1, pageSize: 100 } })
      .then((res) => setUsers(res.data?.items || []))
      .catch(() => setUsers([]));
  }, [task, form]);

  const handleOk = async () => {
    if (!task) return;
    try {
      const values = await form.validateFields();
      const targetUserId = Number(values.targetUserId);
      if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
        message.error('请选择或输入有效的目标用户 ID');
        return;
      }
      setSubmitting(true);
      await axiosInstance.put(`/bpm/task/${task.id}/transfer`, {
        targetUserId,
        reason: values.reason?.trim() || '',
      });
      message.success('任务转办成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '任务转办失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      forceRender
      title={`转办 / 委派任务：${task?.nodeName || ''}`}
      open={Boolean(task)}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText="确认转办"
      width={480}
    >
      <Form form={form} layout="vertical">
        <div style={{ marginBottom: 12, color: '#595959', fontSize: 13 }}>
          流程实例：{task?.processInstance?.name || `#${task?.processInstanceId}`}
        </div>
        {users.length > 0 ? (
          <Form.Item name="targetUserId" label="目标审批人" rules={[{ required: true, message: '请选择目标审批人' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="请选择要转办给的用户"
              options={users.map((u) => ({ label: `${u.nickname || u.username} (#${u.id})`, value: u.id }))}
            />
          </Form.Item>
        ) : (
          <Form.Item
            name="targetUserId"
            label="目标用户 ID"
            rules={[{ required: true, message: '请输入目标用户 ID' }]}
            extra={<Typography.Text type="secondary" style={{ fontSize: 12 }}>未获取到用户下拉列表，可直接输入目标用户编号</Typography.Text>}
          >
            <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入目标审批人用户 ID" />
          </Form.Item>
        )}
        <Form.Item name="reason" label="转办说明" rules={[{ max: 500 }]}>
          <Input.TextArea rows={3} placeholder="选填：输入转办/委派原因" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
