'use client';

import React, { useEffect, useState } from 'react';
import { App, DatePicker, Form, Input, InputNumber, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { RemoteSelect } from '../contract/RemoteSelect';
import { PlanRecord, RETURN_TYPE_OPTIONS, fenToYuan, yuanToFen } from './types';

interface Props {
  open: boolean;
  editing: PlanRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

export const PlanModal: React.FC<Props> = ({ open, editing, onClose, onSaved }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const customerId = Form.useWatch('customerId', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        customerId: editing.customerId,
        contractId: editing.contractId,
        period: editing.period,
        price: fenToYuan(editing.price),
        returnTime: dayjs(editing.returnTime),
        returnType: editing.returnType,
        remindDays: editing.remindDays,
        remark: editing.remark ?? undefined,
      });
    } else {
      form.setFieldsValue({ period: 1, returnType: 1, remindDays: 0, returnTime: dayjs() });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    let v: any;
    try {
      v = await form.validateFields();
    } catch {
      return;
    }
    // 更新使用 partial schema（含默认值），统一提交完整字段
    const payload = {
      customerId: v.customerId,
      contractId: v.contractId,
      period: v.period ?? 1,
      price: yuanToFen(v.price),
      returnTime: (v.returnTime as dayjs.Dayjs).toISOString(),
      returnType: v.returnType ?? 1,
      remindDays: v.remindDays ?? 0,
      remark: v.remark?.trim() ? v.remark.trim() : null,
    };
    setSaving(true);
    try {
      if (editing) await axiosInstance.put(`/crm/receivable-plan/${editing.id}`, payload);
      else await axiosInstance.post('/crm/receivable-plan', payload);
      message.success(editing ? '回款计划已更新' : '回款计划已创建');
      onSaved();
      onClose();
    } catch (err: any) {
      message.error(err?.message || '保存回款计划失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? '编辑回款计划' : '新建回款计划'}
      open={open}
      forceRender
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      okText="保存"
      cancelText="取消"
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: 16 }}
        onValuesChange={(c) => {
          if ('customerId' in c) form.setFieldValue('contractId', undefined);
        }}
      >
        <Form.Item name="customerId" label="客户" rules={[{ required: true, message: '请选择客户' }]}>
          <RemoteSelect url="/crm/customer/page" placeholder="选择客户" />
        </Form.Item>
        <Form.Item name="contractId" label="合同" rules={[{ required: true, message: '请选择合同' }]}>
          <RemoteSelect url="/crm/contract/page" extraParams={customerId ? { customerId } : undefined} placeholder="选择合同" />
        </Form.Item>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Form.Item name="period" label="期数" rules={[{ required: true }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="price" label="计划回款金额（元）" rules={[{ required: true, message: '请输入金额' }]}>
            <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="returnTime" label="计划回款日期" rules={[{ required: true, message: '请选择日期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="returnType" label="回款方式">
            <Select options={RETURN_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item name="remindDays" label="提前提醒天数">
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <Form.Item name="remark" label="备注" rules={[{ max: 500 }]}>
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
};
