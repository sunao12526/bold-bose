'use client';

import React, { useEffect, useState } from 'react';
import { App, Descriptions, Form, Input, Modal } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MesDvRepair } from './types';

interface Props {
  open: boolean;
  record: MesDvRepair | null;
  machineryName?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const RepairFinishModal: React.FC<Props> = ({
  open,
  record,
  machineryName,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      result: '已修复并恢复运行',
    });
  }, [open, record, form]);

  const handleOk = async () => {
    if (!record) return;
    try {
      const values = await form.validateFields();
      const result = values.result?.trim() || '已修复并恢复运行';
      setSaving(true);
      await axiosInstance.put(`/mes/repair/${record.id}/finish`, { result });
      message.success('设备维修已完成，设备状态已恢复为「运行/空闲」');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '完工登记失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="维修完工验收"
      open={open}
      width={520}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      {record && (
        <Descriptions size="small" bordered column={1} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="维修单号">{record.code}</Descriptions.Item>
          <Descriptions.Item label="故障设备">
            {machineryName || `设备 #${record.machineryId}`}
          </Descriptions.Item>
          <Descriptions.Item label="故障描述">{record.faultDesc}</Descriptions.Item>
        </Descriptions>
      )}
      <Form form={form} layout="vertical">
        <Form.Item
          name="result"
          label="维修结果与验收记录"
          rules={[
            { required: true, message: '请填写维修结果' },
            { max: 500, message: '最多 500 个字符' },
          ]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="请填写更换备件、调试验证及恢复情况" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
