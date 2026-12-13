'use client';

import React, { useEffect, useState } from 'react';
import { DatePicker, Form, Input, InputNumber, Modal, Select, Space, message } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { CustomerSelect, centsToYuan, cleanPayload, yuanToCents } from '../customer/shared';
import { BUSINESS_STAGE_OPTIONS, BUSINESS_STATUS_TYPE_OPTIONS } from './constants';

interface Props {
  open: boolean;
  record: any | null;
  onClose: () => void;
  onSaved: () => void;
}

/** 商机新增/编辑弹窗：POST /crm/business、PUT /crm/business/:id（金额前端元 <-> 后端分） */
export const BusinessFormModal: React.FC<Props> = ({ open, record, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (record) {
      form.setFieldsValue({
        name: record.name,
        customerId: record.customerId,
        statusTypeId: record.statusTypeId ?? 1,
        statusId: record.statusId ?? 1,
        contactNextTime: record.contactNextTime ? dayjs(record.contactNextTime) : null,
        dealTime: record.dealTime ? dayjs(record.dealTime) : null,
        totalProductPriceYuan: centsToYuan(record.totalProductPrice),
        discountPercent: record.discountPercent ?? 0,
        totalPriceYuan: centsToYuan(record.totalPrice),
        remark: record.remark ?? '',
      });
    } else {
      form.setFieldsValue({
        statusTypeId: 1,
        statusId: 1,
        totalProductPriceYuan: 0,
        discountPercent: 0,
        totalPriceYuan: 0,
      });
    }
  }, [open, record, form]);

  /** 产品总额或折扣变化时，自动重算商机总金额（仍允许手动覆写） */
  const recalcTotal = (productYuan?: number | null, discount?: number | null) => {
    const base = Number(productYuan) || 0;
    const disc = Math.min(100, Math.max(0, Number(discount) || 0));
    const finalYuan = Number(((base * (100 - disc)) / 100).toFixed(2));
    form.setFieldsValue({ totalPriceYuan: finalYuan });
  };

  const handleSubmit = async (values: any) => {
    const payload = cleanPayload({
      name: values.name,
      customerId: values.customerId,
      statusTypeId: values.statusTypeId ?? null,
      statusId: values.statusId ?? 1,
      contactNextTime: values.contactNextTime ? values.contactNextTime.toISOString() : null,
      dealTime: values.dealTime ? values.dealTime.toISOString() : null,
      totalProductPrice: yuanToCents(values.totalProductPriceYuan),
      discountPercent: Math.round(Number(values.discountPercent) || 0),
      totalPrice: yuanToCents(values.totalPriceYuan),
      remark: values.remark,
    });

    setSaving(true);
    try {
      if (record) await axiosInstance.put(`/crm/business/${record.id}`, payload);
      else await axiosInstance.post('/crm/business', payload);
      message.success(record ? '商机已更新' : '商机已创建');
      onClose();
      onSaved();
    } catch (err: any) {
      message.error(err?.message || '保存商机失败');
    } finally {
      setSaving(false);
    }
  };

  const half = { style: { width: 300 } };

  return (
    <Modal
      forceRender
      title={record ? '编辑商机' : '新增商机'}
      open={open}
      width={680}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={() => form.submit()}
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item
            name="name"
            label="商机名称"
            rules={[
              { required: true, message: '请输入商机名称' },
              { max: 128, message: '最多 128 个字符' },
            ]}
            {...half}
          >
            <Input placeholder="请输入商机名称" />
          </Form.Item>
          <Form.Item
            name="customerId"
            label="关联客户"
            rules={[{ required: true, message: '请选择关联客户' }]}
            {...half}
          >
            <CustomerSelect allowClear={false} placeholder="请选择关联客户（可搜索）" />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="statusTypeId" label="商机状态组" {...half}>
            <Select allowClear options={BUSINESS_STATUS_TYPE_OPTIONS} placeholder="请选择状态组" />
          </Form.Item>
          <Form.Item name="statusId" label="商机阶段" {...half}>
            <Select
              options={BUSINESS_STAGE_OPTIONS.map((s) => ({
                value: s.value,
                label: `${s.label}（赢率 ${s.percent}%）`,
              }))}
              placeholder="请选择阶段"
            />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="totalProductPriceYuan" label="产品总金额（元）" style={{ width: 192 }}>
            <InputNumber
              min={0}
              precision={2}
              style={{ width: '100%' }}
              prefix="¥"
              onChange={(v) => recalcTotal(v, form.getFieldValue('discountPercent'))}
            />
          </Form.Item>
          <Form.Item name="discountPercent" label="整单折扣（%）" style={{ width: 192 }}>
            <InputNumber
              min={0}
              max={100}
              precision={0}
              style={{ width: '100%' }}
              suffix="%"
              onChange={(v) => recalcTotal(form.getFieldValue('totalProductPriceYuan'), v)}
            />
          </Form.Item>
          <Form.Item name="totalPriceYuan" label="商机总金额（元）" style={{ width: 192 }}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
        </Space>
        <Space size="large" style={{ display: 'flex' }} align="start">
          <Form.Item name="dealTime" label="预计成交时间" {...half}>
            <DatePicker showTime style={{ width: '100%' }} placeholder="请选择预计成交时间" />
          </Form.Item>
          <Form.Item name="contactNextTime" label="下次联系时间" {...half}>
            <DatePicker showTime style={{ width: '100%' }} placeholder="请选择下次联系时间" />
          </Form.Item>
        </Space>
        <Form.Item name="remark" label="备注">
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="请输入备注信息" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
