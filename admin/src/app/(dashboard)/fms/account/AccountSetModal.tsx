'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, FmsAccountSet } from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: (created?: FmsAccountSet) => void;
}

const CURRENCY_PRESETS = [
  { value: 'CNY', label: 'CNY - 人民币' },
  { value: 'USD', label: 'USD - 美元' },
  { value: 'HKD', label: 'HKD - 港币' },
  { value: 'EUR', label: 'EUR - 欧元' },
];

export const AccountSetModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      name: '',
      companyName: '',
      startPeriod: dayjs(),
      baseCurrency: 'CNY',
      status: 'ENABLE',
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const periodStr = values.startPeriod ? dayjs(values.startPeriod).format('YYYY-MM') : '';
      const payload = {
        name: values.name.trim(),
        companyName: values.companyName.trim(),
        startPeriod: periodStr,
        baseCurrency: (values.baseCurrency || 'CNY').trim().toUpperCase(),
        status: values.status || 'ENABLE',
      };
      setSaving(true);
      const res = await axiosInstance.post<FmsAccountSet>('/fms/account-set', payload);
      message.success('财务账套创建成功');
      onClose();
      onSuccess(res.data);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建财务账套失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="新建财务账套"
      open={open}
      width={560}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="name"
          label="账套名称"
          rules={[
            { required: true, message: '请输入账套名称' },
            { max: 100, message: '最多 100 个字符' },
          ]}
        >
          <Input placeholder="例如：2026 年度集团总账套" />
        </Form.Item>
        <Form.Item
          name="companyName"
          label="核算企业名称"
          rules={[
            { required: true, message: '请输入核算企业名称' },
            { max: 128, message: '最多 128 个字符' },
          ]}
        >
          <Input placeholder="例如：星海智能科技有限公司" />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="startPeriod"
              label="启用会计期间"
              rules={[{ required: true, message: '请选择启用期间' }]}
            >
              <DatePicker picker="month" format="YYYY-MM" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="baseCurrency"
              label="记账本位币"
              rules={[
                { required: true, message: '请选择本位币' },
                { max: 16, message: '最多 16 个字符' },
              ]}
            >
              <Select options={CURRENCY_PRESETS} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="status"
              label="账套状态"
              rules={[{ required: true, message: '请选择状态' }]}
            >
              <Select
                options={COMMON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
