'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { LEAVE_TYPE_OPTIONS, SimpleEmployee } from './types';

interface Props {
  open: boolean;
  employees: SimpleEmployee[];
  onClose: () => void;
  onSuccess: () => void;
}

export const LeaveModal: React.FC<Props> = ({ open, employees, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const start = dayjs().hour(9).minute(0).second(0);
    const end = dayjs().hour(18).minute(0).second(0);
    form.setFieldsValue({
      leaveType: 1,
      timeRange: [start, end],
      days: 1,
      reason: '',
    });
  }, [open, form]);

  const handleRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (!dates || !dates[0] || !dates[1]) return;
    const diffHours = dates[1].diff(dates[0], 'hour', true);
    if (diffHours > 0) {
      const estimated = Math.max(0.5, Math.round((diffHours / 8) * 2) / 2);
      form.setFieldValue('days', estimated);
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const [start, end]: [Dayjs, Dayjs] = values.timeRange;
      if (!end.isAfter(start)) {
        message.error('结束时间必须晚于开始时间');
        return;
      }
      setSaving(true);
      await axiosInstance.post('/hrm/attendance/leave', {
        employeeId: Number(values.employeeId),
        leaveType: Number(values.leaveType),
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        days: Number(values.days),
        reason: values.reason.trim(),
      });
      message.success('请假申请已提交，等待审批');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交请假申请失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="发起员工请假申请"
      open={open}
      width={580}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="employeeId"
              label="请假员工"
              rules={[{ required: true, message: '请选择请假员工' }]}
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
          </Col>
          <Col span={12}>
            <Form.Item
              name="leaveType"
              label="请假类型"
              rules={[{ required: true, message: '请选择请假类型' }]}
            >
              <Select options={LEAVE_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={16}>
            <Form.Item
              name="timeRange"
              label="请假时间范围"
              rules={[{ required: true, message: '请选择请假起止时间' }]}
            >
              <DatePicker.RangePicker
                showTime={{ format: 'HH:mm' }}
                format="YYYY-MM-DD HH:mm"
                style={{ width: '100%' }}
                onChange={handleRangeChange}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="days"
              label="请假天数"
              rules={[
                { required: true, message: '请输入天数' },
                { type: 'number', min: 0.5, message: '须大于 0' },
              ]}
            >
              <InputNumber min={0.5} step={0.5} precision={1} style={{ width: '100%' }} addonAfter="天" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="reason"
          label="请假事由"
          rules={[
            { required: true, message: '请填写请假事由' },
            { max: 500, message: '最多 500 个字符' },
          ]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="请简述请假原因与工作交接安排" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
