'use client';

import React, { useEffect, useState } from 'react';
import { Alert, App, DatePicker, Form, Input, Modal } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { HrmEmployee } from './types';

interface Props {
  open: boolean;
  employee: HrmEmployee | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const QuitModal: React.FC<Props> = ({ open, employee, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      quitDate: dayjs(),
      quitReason: '个人原因离职',
    });
  }, [open, employee, form]);

  const handleOk = async () => {
    if (!employee) return;
    try {
      const values = await form.validateFields();
      setSaving(true);
      await axiosInstance.put(`/hrm/employee/${employee.id}/quit`, {
        quitDate: values.quitDate.format('YYYY-MM-DD'),
        quitReason: values.quitReason?.trim() || '个人原因离职',
      });
      message.success(`已为 ${employee.name} 办理离职，名下生效劳动合同已自动终止`);
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '办理员工离职失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={employee ? `办理离职 - ${employee.name} (${employee.jobNumber})` : '办理员工离职'}
      open={open}
      width={500}
      okText="确认办理离职"
      okButtonProps={{ danger: true }}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 16 }}
        message="离职后该员工在职状态将变更为「已离职」，且名下所有「生效中」的劳动合同将在事务内自动终止。"
      />
      <Form form={form} layout="vertical">
        <Form.Item
          name="quitDate"
          label="离职日期"
          rules={[{ required: true, message: '请选择离职日期' }]}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item
          name="quitReason"
          label="离职原因"
          rules={[{ required: true, message: '请填写离职原因' }, { max: 255, message: '最多 255 个字符' }]}
        >
          <Input.TextArea rows={3} maxLength={255} showCount placeholder="请填写离职原因" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
