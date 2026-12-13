'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { SimpleEmployee } from './types';

interface Props {
  open: boolean;
  employees: SimpleEmployee[];
  onClose: () => void;
  onSuccess: () => void;
}

const getDefaultQuarter = () => {
  const now = dayjs();
  const quarter = Math.floor(now.month() / 3) + 1;
  return `${now.year()}-Q${quarter}`;
};

export const PerformanceCreateModal: React.FC<Props> = ({
  open,
  employees,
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
      period: getDefaultQuarter(),
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      setSaving(true);
      await axiosInstance.post('/hrm/performance', {
        employeeId: Number(v.employeeId),
        period: v.period.trim(),
      });
      message.success('绩效考核单已发起');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '发起绩效考核失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="发起员工绩效考核"
      open={open}
      width={480}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="employeeId"
          label="考核员工"
          rules={[{ required: true, message: '请选择考核员工' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择员工"
            options={employees.map((e) => ({
              value: e.id,
              label: `${e.name} (${e.jobNumber})`,
            }))}
          />
        </Form.Item>
        <Form.Item
          name="period"
          label="考核周期"
          rules={[
            { required: true, message: '请填写考核周期' },
            { max: 32, message: '最多 32 个字符' },
          ]}
          extra="如 2026-Q4、2026-H2 或 2026-12"
        >
          <Input placeholder="例如 2026-Q4" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
