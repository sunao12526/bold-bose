'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, yuanToCents } from './types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const InsuranceModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      name: '',
      city: '',
      minBaseYuan: 4000,
      maxBaseYuan: 30000,
      personalRatePct: 10.5,
      companyRatePct: 28,
      status: 'ENABLE',
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      if (Number(v.maxBaseYuan) < Number(v.minBaseYuan)) {
        message.error('缴纳基数上限不能小于下限');
        return;
      }
      setSaving(true);
      await axiosInstance.post('/hrm/insurance-scheme', {
        name: v.name.trim(),
        city: v.city?.trim() ? v.city.trim() : null,
        minBase: yuanToCents(v.minBaseYuan),
        maxBase: yuanToCents(v.maxBaseYuan),
        personalRate: Number((Number(v.personalRatePct) / 100).toFixed(4)),
        companyRate: Number((Number(v.companyRatePct) / 100).toFixed(4)),
        status: v.status || 'ENABLE',
      });
      message.success('社保缴纳方案创建成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建社保缴纳方案失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="新增社保公积金缴纳方案"
      open={open}
      width={600}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="name"
              label="方案名称"
              rules={[{ required: true, message: '请输入方案名称' }, { max: 100 }]}
            >
              <Input placeholder="如 2026 上海标准五险一金" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="city" label="适用城市（选填）" rules={[{ max: 64 }]}>
              <Input placeholder="如 上海 / 北京 / 深圳" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="minBaseYuan"
              label="缴费基数下限（元）"
              rules={[{ required: true, message: '请输入基数下限' }, { type: 'number', min: 0 }]}
            >
              <InputNumber min={0} precision={2} step={500} style={{ width: '100%' }} addonBefore="¥" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="maxBaseYuan"
              label="缴费基数上限（元）"
              rules={[{ required: true, message: '请输入基数上限' }, { type: 'number', min: 0 }]}
            >
              <InputNumber min={0} precision={2} step={1000} style={{ width: '100%' }} addonBefore="¥" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="personalRatePct"
              label="个人缴纳比例"
              rules={[{ required: true, message: '请输入个人比例' }, { type: 'number', min: 0, max: 100 }]}
            >
              <InputNumber min={0} max={100} step={0.5} precision={2} style={{ width: '100%' }} addonAfter="%" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="companyRatePct"
              label="公司缴纳比例"
              rules={[{ required: true, message: '请输入公司比例' }, { type: 'number', min: 0, max: 100 }]}
            >
              <InputNumber min={0} max={100} step={0.5} precision={2} style={{ width: '100%' }} addonAfter="%" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="status" label="方案状态" rules={[{ required: true }]}>
              <Select options={COMMON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
