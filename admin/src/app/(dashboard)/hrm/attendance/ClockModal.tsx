'use client';

import React, { useEffect, useState } from 'react';
import { Alert, App, DatePicker, Form, Input, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import { SimpleEmployee } from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  employees: SimpleEmployee[];
  defaultEmployeeId?: number;
  defaultClockDate?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const ClockModal: React.FC<Props> = ({
  open,
  employees,
  defaultEmployeeId,
  defaultClockDate,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const parsedDate = defaultClockDate
      ? dayjs(defaultClockDate, 'YYYY-MM-DD')
      : dayjs();
    form.setFieldsValue({
      employeeId: defaultEmployeeId,
      clockDate: parsedDate.isValid() ? parsedDate : dayjs(),
      location: '公司总部办公区',
    });
  }, [open, defaultEmployeeId, defaultClockDate, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload: Record<string, any> = {
        employeeId: Number(values.employeeId),
        clockDate: values.clockDate ? values.clockDate.format('YYYY-MM-DD') : undefined,
      };
      if (values.location?.trim()) {
        payload.location = values.location.trim();
      }
      setSaving(true);
      const res = await axiosInstance.post('/hrm/attendance/clock', payload);
      const isClockOut = Boolean(res.data?.clockOutAt);
      message.success(isClockOut ? '下班打卡 / 补卡记录已更新' : '上班打卡 / 补卡记录已创建');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交考勤打卡失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="员工上下班打卡 / 补卡"
      open={open}
      width={500}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="同一员工在同一日期首次提交记录「上班时间」，再次提交将自动更新「下班时间」；选择历史日期可用于考勤补卡。"
      />
      <Form form={form} layout="vertical">
        <Form.Item
          name="employeeId"
          label="打卡员工"
          rules={[{ required: true, message: '请选择打卡员工' }]}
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
          name="clockDate"
          label="考勤日期"
          rules={[{ required: true, message: '请选择考勤日期' }]}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item
          name="location"
          label="打卡地点（选填）"
          rules={[{ max: 255, message: '最多 255 个字符' }]}
        >
          <Input placeholder="如 公司总部 / 研发中心 / 远程办公" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
