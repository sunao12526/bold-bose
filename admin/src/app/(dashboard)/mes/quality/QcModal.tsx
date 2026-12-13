'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { QC_TYPE_OPTIONS, SimpleItem, SimpleWorkOrder } from './types';

interface Props {
  open: boolean;
  items: SimpleItem[];
  workOrders: SimpleWorkOrder[];
  onClose: () => void;
  onSuccess: () => void;
}

export const QcModal: React.FC<Props> = ({ open, items, workOrders, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      code: '',
      qcType: 'IPQC',
      checkQty: 10,
      qualifiedQty: 10,
      defectQty: 0,
      remark: '',
    });
  }, [open, form]);

  const handleWorkOrderChange = (woId?: number) => {
    if (!woId) return;
    const wo = workOrders.find((w) => w.id === woId);
    if (wo?.productItemId) {
      form.setFieldValue('itemId', wo.productItemId);
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const checkQty = Number(values.checkQty);
      const qualifiedQty = Number(values.qualifiedQty);
      const defectQty = Number(values.defectQty ?? 0);
      if (qualifiedQty + defectQty > checkQty) {
        message.error('合格数与不合格数之和不能大于检验总数');
        return;
      }
      const payload: Record<string, any> = {
        qcType: values.qcType,
        workOrderId: values.workOrderId ? Number(values.workOrderId) : null,
        itemId: Number(values.itemId),
        checkQty,
        qualifiedQty,
        defectQty,
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      if (values.code?.trim()) {
        payload.code = values.code.trim();
      }
      setSaving(true);
      await axiosInstance.post('/mes/qc', payload);
      message.success('质量检验单已录入');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '录入质检单失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="录入质量检验单"
      open={open}
      width={620}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="qcType"
              label="检验类型"
              rules={[{ required: true, message: '请选择检验类型' }]}
            >
              <Select options={QC_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="code"
              label="质检单号（选填）"
              rules={[{ max: 64, message: '最多 64 个字符' }]}
            >
              <Input placeholder="留空将自动生成 QC 编号" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="workOrderId" label="关联生产工单（选填）">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="选择关联生产工单"
                onChange={handleWorkOrderChange}
                options={workOrders.map((wo) => ({ value: wo.id, label: `${wo.code} · ${wo.name}` }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="itemId"
              label="受检物料 / 产品"
              rules={[{ required: true, message: '请选择受检物料或产品' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择物料或产品"
                options={items.map((it) => ({ value: it.id, label: `${it.name} (${it.code})` }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="checkQty"
              label="检验总数"
              rules={[
                { required: true, message: '请输入检验总数' },
                { type: 'number', min: 1, message: '至少为 1' },
              ]}
            >
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="qualifiedQty"
              label="合格数量"
              rules={[
                { required: true, message: '请输入合格数' },
                { type: 'number', min: 0, message: '不能小于 0' },
              ]}
            >
              <InputNumber min={0} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="defectQty"
              label="不合格数量"
              rules={[{ type: 'number', min: 0, message: '不能小于 0' }]}
            >
              <InputNumber min={0} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="质检说明 / 缺陷记录" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写抽检方法、缺陷项或判定依据" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
