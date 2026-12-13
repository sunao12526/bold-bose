'use client';

import React, { useEffect, useState } from 'react';
import { App, DatePicker, Form, Input, InputNumber, Modal } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { RemoteSelect } from './RemoteSelect';
import { ContractRecord, fenToYuan, yuanToFen } from './types';

interface Props {
  open: boolean;
  editing: ContractRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

const toIso = (v?: dayjs.Dayjs | null) => (v ? v.toISOString() : null);

export const ContractModal: React.FC<Props> = ({ open, editing, onClose, onSaved }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const customerId = Form.useWatch('customerId', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        no: editing.no,
        customerId: editing.customerId,
        businessId: editing.businessId ?? undefined,
        contactId: editing.contactId ?? undefined,
        orderDate: editing.orderDate ? dayjs(editing.orderDate) : undefined,
        startTime: editing.startTime ? dayjs(editing.startTime) : undefined,
        endTime: editing.endTime ? dayjs(editing.endTime) : undefined,
        totalProductPrice: fenToYuan(editing.totalProductPrice),
        discountPercent: editing.discountPercent,
        totalPrice: fenToYuan(editing.totalPrice),
        remark: editing.remark ?? undefined,
      });
    } else {
      form.setFieldsValue({ orderDate: dayjs(), totalProductPrice: 0, discountPercent: 0, totalPrice: 0 });
    }
  }, [open, editing, form]);

  /** 产品总金额或折扣变化时，自动计算合同金额（仍可手动调整） */
  const recalc = (changed: Record<string, unknown>, all: { totalProductPrice?: number; discountPercent?: number }) => {
    // 切换客户后，清空已选商机与联系人
    if ('customerId' in changed) form.setFieldsValue({ businessId: undefined, contactId: undefined });
    if ('totalProductPrice' in changed || 'discountPercent' in changed) {
      const p = all.totalProductPrice ?? 0;
      const d = all.discountPercent ?? 0;
      form.setFieldValue('totalPrice', Number(((p * (100 - d)) / 100).toFixed(2)));
    }
  };

  const handleOk = async () => {
    let v: any;
    try {
      v = await form.validateFields();
    } catch {
      return;
    }
    // 更新为 partial schema，且 zod 默认值会在缺省时生效，因此始终提交完整字段
    const payload = {
      name: v.name,
      customerId: v.customerId,
      businessId: v.businessId ?? null,
      contactId: v.contactId ?? null,
      orderDate: toIso(v.orderDate),
      startTime: toIso(v.startTime),
      endTime: toIso(v.endTime),
      totalProductPrice: yuanToFen(v.totalProductPrice),
      discountPercent: v.discountPercent ?? 0,
      totalPrice: yuanToFen(v.totalPrice),
      remark: v.remark?.trim() ? v.remark.trim() : null,
      ...(!editing && v.no?.trim() ? { no: v.no.trim() } : {}),
    };
    setSaving(true);
    try {
      if (editing) await axiosInstance.put(`/crm/contract/${editing.id}`, payload);
      else await axiosInstance.post('/crm/contract', payload);
      message.success(editing ? '合同已更新' : '合同已创建，进入审批中');
      onSaved();
      onClose();
    } catch (err: any) {
      message.error(err?.message || '保存合同失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? '编辑合同' : '新建合同'}
      open={open}
      forceRender
      width={680}
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      okText="保存"
      cancelText="取消"
    >
      <Form form={form} layout="vertical" onValuesChange={recalc} style={{ marginTop: 16 }}>
        <Form.Item name="name" label="合同名称" rules={[{ required: true, message: '请输入合同名称' }, { max: 128 }]}>
          <Input placeholder="请输入合同名称" />
        </Form.Item>
        <Form.Item name="no" label="合同编号" extra="留空则由系统自动生成">
          <Input placeholder="留空自动生成" maxLength={64} disabled={!!editing} />
        </Form.Item>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Form.Item name="customerId" label="关联客户" rules={[{ required: true, message: '请选择客户' }]}>
            <RemoteSelect url="/crm/customer/page" placeholder="选择客户" />
          </Form.Item>
          <Form.Item name="businessId" label="关联商机">
            <RemoteSelect url="/crm/business/page" extraParams={customerId ? { customerId } : undefined} placeholder="选择商机" />
          </Form.Item>
          <Form.Item name="contactId" label="客户签约人">
            <RemoteSelect url="/crm/contact/page" extraParams={customerId ? { customerId } : undefined} placeholder="选择联系人" />
          </Form.Item>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Form.Item name="orderDate" label="下单日期" rules={[{ required: true, message: '请选择下单日期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="startTime" label="合同开始时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="endTime" label="合同结束时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Form.Item name="totalProductPrice" label="产品总金额（元）">
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="discountPercent" label="整单折扣（%）">
            <InputNumber min={0} max={100} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="totalPrice" label="合同金额（元）">
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <Form.Item name="remark" label="备注" rules={[{ max: 500 }]}>
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
};
