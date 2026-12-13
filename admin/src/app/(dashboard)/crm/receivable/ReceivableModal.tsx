'use client';

import React, { useEffect, useState } from 'react';
import { App, DatePicker, Form, Input, InputNumber, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { RemoteSelect } from '../contract/RemoteSelect';
import { PlanRecord, RETURN_TYPE_OPTIONS, fenToYuan, yuanToFen } from './types';

interface Props {
  open: boolean;
  /** 从回款计划一键登记回款时的预填计划 */
  fromPlan: PlanRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

export const ReceivableModal: React.FC<Props> = ({ open, fromPlan, onClose, onSaved }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const customerId = Form.useWatch('customerId', form);
  const contractId = Form.useWatch('contractId', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (fromPlan) {
      form.setFieldsValue({
        customerId: fromPlan.customerId,
        contractId: fromPlan.contractId,
        planId: fromPlan.id,
        price: fenToYuan(fromPlan.price),
        returnType: fromPlan.returnType,
        returnTime: dayjs(),
      });
    } else {
      form.setFieldsValue({ returnType: 1, returnTime: dayjs() });
    }
  }, [open, fromPlan, form]);

  const handleOk = async () => {
    let v: any;
    try {
      v = await form.validateFields();
    } catch {
      return;
    }
    const payload = {
      ...(v.no?.trim() ? { no: v.no.trim() } : {}),
      planId: v.planId ?? null,
      customerId: v.customerId,
      contractId: v.contractId,
      returnTime: (v.returnTime as dayjs.Dayjs).toISOString(),
      returnType: v.returnType ?? 1,
      price: yuanToFen(v.price),
      remark: v.remark?.trim() ? v.remark.trim() : null,
    };
    setSaving(true);
    try {
      await axiosInstance.post('/crm/receivable', payload);
      message.success('回款记录已创建，进入审批中');
      onSaved();
      onClose();
    } catch (err: any) {
      message.error(err?.message || '创建回款记录失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="新建回款"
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
          if ('customerId' in c) form.setFieldsValue({ contractId: undefined, planId: undefined });
          if ('contractId' in c) form.setFieldValue('planId', undefined);
        }}
      >
        <Form.Item name="no" label="回款编号" extra="留空则由系统自动生成">
          <Input maxLength={64} placeholder="留空自动生成" />
        </Form.Item>
        <Form.Item name="customerId" label="客户" rules={[{ required: true, message: '请选择客户' }]}>
          <RemoteSelect url="/crm/customer/page" placeholder="选择客户" />
        </Form.Item>
        <Form.Item name="contractId" label="合同" rules={[{ required: true, message: '请选择合同' }]}>
          <RemoteSelect url="/crm/contract/page" extraParams={customerId ? { customerId } : undefined} placeholder="选择合同" />
        </Form.Item>
        <Form.Item name="planId" label="关联回款计划" extra="审批通过后将回写该计划的已回款标记">
          <PlanSelect contractId={contractId} />
        </Form.Item>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Form.Item name="price" label="回款金额（元）" rules={[{ required: true, message: '请输入金额' }]}>
            <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="returnTime" label="回款日期" rules={[{ required: true, message: '请选择日期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="returnType" label="回款方式">
            <Select options={RETURN_TYPE_OPTIONS} />
          </Form.Item>
        </div>
        <Form.Item name="remark" label="备注" rules={[{ max: 500 }]}>
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
};

/** 按合同加载其回款计划的下拉 */
const PlanSelect: React.FC<{
  contractId?: number;
  value?: number | null;
  onChange?: (v: number | null) => void;
}> = ({ contractId, value, onChange }) => {
  const [options, setOptions] = useState<{ value: number; label: string }[]>([]);

  useEffect(() => {
    if (!contractId) {
      setOptions([]);
      return;
    }
    axiosInstance
      .get<{ items: PlanRecord[] }>('/crm/receivable-plan/page', { params: { page: 1, pageSize: 100, contractId } })
      .then((res) =>
        setOptions(
          (res.data?.items ?? []).map((p) => ({
            value: p.id,
            label: `第 ${p.period} 期 / ¥${fenToYuan(p.price)}${p.receivableId ? '（已回款）' : ''}`,
          })),
        ),
      )
      .catch(() => setOptions([]));
  }, [contractId]);

  return (
    <Select
      allowClear
      placeholder={contractId ? '可选，选择回款计划' : '请先选择合同'}
      disabled={!contractId}
      options={options}
      value={value ?? undefined}
      onChange={(v) => onChange?.(v ?? null)}
    />
  );
};
