'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { ANDON_LEVEL_OPTIONS, SimpleWorkOrder, SimpleWorkstation } from './types';

interface Props {
  open: boolean;
  workstations: SimpleWorkstation[];
  workOrders: SimpleWorkOrder[];
  onClose: () => void;
  onSuccess: () => void;
}

export const AndonCreateModal: React.FC<Props> = ({
  open,
  workstations,
  workOrders,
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
      level: 2,
      reason: '',
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        workstationId: Number(values.workstationId),
        workOrderId: values.workOrderId ? Number(values.workOrderId) : null,
        level: Number(values.level ?? 2),
        reason: values.reason.trim(),
      };
      setSaving(true);
      await axiosInstance.post('/mes/andon', payload);
      message.success('安灯呼叫已发出并实时推送告警');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '触发安灯呼叫失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="发起产线安灯呼叫"
      open={open}
      width={560}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name="workstationId"
              label="异常工作站"
              rules={[{ required: true, message: '请选择异常工作站' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择发生异常的工位"
                options={workstations.map((st) => ({
                  value: st.id,
                  label: `${st.name} (${st.code})`,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item
              name="level"
              label="呼叫级别"
              rules={[{ required: true, message: '请选择级别' }]}
            >
              <Select options={ANDON_LEVEL_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="workOrderId" label="关联生产工单（选填）">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="可选关联当前在制工单"
            options={workOrders.map((wo) => ({ value: wo.id, label: `${wo.code} · ${wo.name}` }))}
          />
        </Form.Item>
        <Form.Item
          name="reason"
          label="异常呼叫原因"
          rules={[
            { required: true, message: '请填写异常原因' },
            { max: 255, message: '最多 255 个字符' },
          ]}
        >
          <Input.TextArea rows={3} maxLength={255} showCount placeholder="例如：贴片机缺料、夹具异常或品质批量不良" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
