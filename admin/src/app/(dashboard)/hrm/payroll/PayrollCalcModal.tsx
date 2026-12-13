'use client';

import React, { useEffect, useState } from 'react';
import { Alert, App, Col, DatePicker, Form, InputNumber, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import {
  HrmPayrollRecord,
  SimpleEmployee,
  centsToYuan,
  fmtYuan,
  yuanToCents,
} from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  employees: SimpleEmployee[];
  defaultRecord: HrmPayrollRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const PayrollCalcModal: React.FC<Props> = ({
  open,
  employees,
  defaultRecord,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (defaultRecord) {
      const m = dayjs(defaultRecord.month, 'YYYY-MM');
      form.setFieldsValue({
        employeeId: defaultRecord.employeeId,
        month: m.isValid() ? m : dayjs(),
        bonusYuan: centsToYuan(defaultRecord.bonus),
        allowanceYuan: centsToYuan(defaultRecord.allowance),
      });
    } else {
      form.setFieldsValue({
        month: dayjs(),
        bonusYuan: 0,
        allowanceYuan: 0,
      });
    }
  }, [open, defaultRecord, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      setSaving(true);
      const res = await axiosInstance.post('/hrm/payroll/calculate', {
        employeeId: Number(v.employeeId),
        month: v.month.format('YYYY-MM'),
        bonus: yuanToCents(v.bonusYuan ?? 0),
        allowance: yuanToCents(v.allowanceYuan ?? 0),
      });
      message.success(
        `薪资核算完成，实发金额 ${fmtYuan(res.data?.actualPay)}（个税 ${fmtYuan(res.data?.incomeTax)}）`,
      );
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '自动核算月薪失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={defaultRecord ? `重新核算月度薪资 (${defaultRecord.month})` : '自动核算员工月度薪资'}
      open={open}
      width={560}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="系统自动读取员工基本工资及关联社保方案（按基数上下限截断），并基于 5,000 元个税起征点累进核算个税与实发工资；同员工同月份重复核算将覆盖更新。"
      />
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name="employeeId"
              label="核算员工"
              rules={[{ required: true, message: '请选择核算员工' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                disabled={!!defaultRecord}
                placeholder="请选择员工"
                options={employees.map((e) => ({
                  value: e.id,
                  label: `${e.name} (${e.jobNumber}) · 基本工资 ${fmtYuan(e.baseSalary)}`,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item
              name="month"
              label="核算月份"
              rules={[{ required: true, message: '请选择月份' }]}
            >
              <DatePicker
                picker="month"
                format="YYYY-MM"
                style={{ width: '100%' }}
                disabled={!!defaultRecord}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="bonusYuan"
              label="绩效奖金（元）"
              rules={[{ type: 'number', min: 0, message: '不能小于 0' }]}
            >
              <InputNumber min={0} precision={2} step={100} style={{ width: '100%' }} addonBefore="¥" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="allowanceYuan"
              label="津贴补贴（元）"
              rules={[{ type: 'number', min: 0, message: '不能小于 0' }]}
            >
              <InputNumber min={0} precision={2} step={100} style={{ width: '100%' }} addonBefore="¥" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
