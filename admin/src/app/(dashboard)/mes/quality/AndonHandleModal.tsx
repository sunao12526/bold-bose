'use client';

import React, { useEffect, useState } from 'react';
import { App, Descriptions, Form, Input, Modal } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MesAndonRecord } from './types';

interface Props {
  open: boolean;
  record: MesAndonRecord | null;
  workstationName?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const AndonHandleModal: React.FC<Props> = ({
  open,
  record,
  workstationName,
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
      handleRemark: '已现场处理并恢复生产',
    });
  }, [open, record, form]);

  const handleOk = async () => {
    if (!record) return;
    try {
      const values = await form.validateFields();
      const handleRemark = values.handleRemark?.trim() || '已现场处理';
      setSaving(true);
      await axiosInstance.put(`/mes/andon/${record.id}/handle`, { handleRemark });
      message.success('安灯异常已闭环处理');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '处理安灯异常失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="响应并闭环安灯异常"
      open={open}
      width={520}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      {record && (
        <Descriptions size="small" bordered column={1} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="异常工位">
            {workstationName || `工作站 #${record.workstationId}`}
          </Descriptions.Item>
          <Descriptions.Item label="呼叫原因">{record.reason}</Descriptions.Item>
        </Descriptions>
      )}
      <Form form={form} layout="vertical">
        <Form.Item
          name="handleRemark"
          label="处理措施与结果说明"
          rules={[
            { required: true, message: '请填写处理说明' },
            { max: 500, message: '最多 500 个字符' },
          ]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="请填写现场排查与闭环措施" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
