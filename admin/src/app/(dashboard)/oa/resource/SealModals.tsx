'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, OaSeal, SEAL_TYPE_OPTIONS } from './types';

interface CreateSealProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateSealModal: React.FC<CreateSealProps> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ name: '', type: 1, keeper: '', status: 'ENABLE' });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await axiosInstance.post('/oa/seal', {
        name: values.name.trim(),
        type: Number(values.type ?? 1),
        keeper: values.keeper?.trim() ? values.keeper.trim() : null,
        status: values.status || 'ENABLE',
      });
      message.success('印章档案登记成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '登记印章失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal forceRender title="登记印章档案" open={open} width={520} confirmLoading={saving} onCancel={onClose} onOk={handleOk}>
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="印章名称" rules={[{ required: true, message: '请输入印章名称' }, { max: 100 }]}>
          <Input placeholder="例如：总公司行政公章" maxLength={100} />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="type" label="印章类型" rules={[{ required: true, message: '请选择印章类型' }]}>
              <Select options={SEAL_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="status" label="状态" rules={[{ required: true }]}>
              <Select options={COMMON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="keeper" label="保管人" rules={[{ max: 64 }]}>
          <Input placeholder="填写行政/财务印章保管人姓名" maxLength={64} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

interface ApplySealProps {
  open: boolean;
  seals: OaSeal[];
  defaultSealId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const ApplySealModal: React.FC<ApplySealProps> = ({
  open,
  seals,
  defaultSealId,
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
      sealId: defaultSealId,
      title: '',
      count: 1,
      reason: '',
    });
  }, [open, defaultSealId, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await axiosInstance.post('/oa/seal/apply', {
        sealId: Number(values.sealId),
        title: values.title.trim(),
        count: Number(values.count ?? 1),
        reason: values.reason.trim(),
      });
      message.success('用印申请提交成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交用印申请失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal forceRender title="提交用印申请" open={open} width={540} confirmLoading={saving} onCancel={onClose} onOk={handleOk}>
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={16}>
            <Form.Item name="sealId" label="申请印章" rules={[{ required: true, message: '请选择印章' }]}>
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择印章"
                options={seals.map((s) => ({
                  value: s.id,
                  label: `${s.name}${s.keeper ? `（保管人：${s.keeper}）` : ''}`,
                  disabled: s.status !== 'ENABLE',
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="count" label="盖章份数" rules={[{ required: true, message: '请输入份数' }]}>
              <InputNumber min={1} max={999} precision={0} style={{ width: '100%' }} addonAfter="份" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="title" label="用印文件名称" rules={[{ required: true, message: '请输入用印文件名称' }, { max: 200 }]}>
          <Input placeholder="例如：年度技术合作框架协议" maxLength={200} />
        </Form.Item>
        <Form.Item name="reason" label="用印事由" rules={[{ required: true, message: '请填写用印事由' }, { max: 500 }]}>
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="说明用印用途、合作方及文件用途" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
