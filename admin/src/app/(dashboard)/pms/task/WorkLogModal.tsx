'use client';

import React, { useEffect, useState } from 'react';
import { App, Descriptions, Form, Input, InputNumber, Modal } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { PmsWorkItem, PmsWorkLog } from './types';

interface Props {
  open: boolean;
  workItem: PmsWorkItem | null;
  onClose: () => void;
  onSuccess: (log: PmsWorkLog, updatedItem: PmsWorkItem) => void;
}

export const WorkLogModal: React.FC<Props> = ({ open, workItem, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ hours: 2, content: '' });
  }, [open, workItem, form]);

  const handleOk = async () => {
    if (!workItem) return;
    try {
      const v = await form.validateFields();
      const payload: { hours: number; content?: string } = {
        hours: Number(v.hours),
      };
      if (v.content?.trim()) payload.content = v.content.trim();
      setSaving(true);
      const res = await axiosInstance.post(`/pms/work-item/${workItem.id}/work-log`, payload);
      const createdLog: PmsWorkLog = {
        ...(res.data?.log || {
          id: Date.now(),
          workItemId: workItem.id,
          userId: 0,
          hours: payload.hours,
          content: payload.content ?? null,
          createdAt: new Date().toISOString(),
        }),
        workItemTitle: workItem.title,
      };
      const updatedItem: PmsWorkItem = res.data?.workItem || {
        ...workItem,
        actualHours: Number(workItem.actualHours || 0) + payload.hours,
      };
      message.success(`已登记 ${payload.hours} 小时工时，累计实际工时 ${updatedItem.actualHours}h`);
      onSuccess(createdLog, updatedItem);
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '登记工时失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="登记工作项工时"
      open={open}
      forceRender
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={500}
    >
      {workItem && (
        <Descriptions size="small" column={2} bordered style={{ marginBottom: 16 }}>
          <Descriptions.Item label="工作项" span={2}>
            #{workItem.id} {workItem.title}
          </Descriptions.Item>
          <Descriptions.Item label="预估工时">{workItem.estimatedHours} h</Descriptions.Item>
          <Descriptions.Item label="已登记工时">{workItem.actualHours} h</Descriptions.Item>
        </Descriptions>
      )}
      <Form form={form} layout="vertical">
        <Form.Item
          name="hours"
          label="本次投入工时（小时）"
          rules={[
            { required: true, message: '请输入投入工时' },
            { type: 'number', min: 0.1, message: '工时必须大于 0' },
          ]}
        >
          <InputNumber min={0.5} max={240} step={0.5} precision={1} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="content"
          label="工作内容说明"
          rules={[{ max: 500, message: '说明不超过 500 个字符' }]}
        >
          <Input.TextArea rows={3} placeholder="记录本次完成的进展、代码提交或问题排查情况" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
