'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SimpleItem, SimpleWorkshop } from './types';

interface Props {
  open: boolean;
  items: SimpleItem[];
  workshops: SimpleWorkshop[];
  onClose: () => void;
  onSuccess: () => void;
}

export const WorkOrderModal: React.FC<Props> = ({
  open,
  items,
  workshops,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const productOptions = useMemo(() => {
    const sorted = [...items].sort((a, b) => {
      if (a.itemOrProd === 'PRODUCT' && b.itemOrProd !== 'PRODUCT') return -1;
      if (a.itemOrProd !== 'PRODUCT' && b.itemOrProd === 'PRODUCT') return 1;
      return b.id - a.id;
    });
    return sorted.map((i) => ({
      value: i.id,
      label: `[${i.itemOrProd === 'PRODUCT' ? '成品' : '物料'}] ${i.name} (${i.code})`,
    }));
  }, [items]);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      code: '',
      quantity: 100,
      remark: '',
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload: Record<string, any> = {
        name: values.name.trim(),
        productItemId: Number(values.productItemId),
        workshopId: values.workshopId ? Number(values.workshopId) : null,
        quantity: Number(values.quantity),
        requestDate: values.requestDate ? values.requestDate.format('YYYY-MM-DD') : null,
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      if (values.code?.trim()) {
        payload.code = values.code.trim();
      }
      setSaving(true);
      await axiosInstance.post('/mes/work-order', payload);
      message.success('生产工单已创建（草稿状态）');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建生产工单失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="新建生产工单"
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
              name="code"
              label="工单编号（选填）"
              rules={[{ max: 64, message: '最多 64 个字符' }]}
            >
              <Input placeholder="留空将自动生成 WO 编号" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="name"
              label="工单名称"
              rules={[
                { required: true, message: '请输入工单名称' },
                { max: 128, message: '最多 128 个字符' },
              ]}
            >
              <Input placeholder="例如：12月智能控制器批次生产" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="productItemId"
              label="生产产品"
              rules={[{ required: true, message: '请选择生产产品' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择产品"
                options={productOptions}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="workshopId" label="指派车间">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="可选指派生产车间"
                options={workshops.map((w) => ({ value: w.id, label: `${w.name} (${w.code})` }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="quantity"
              label="计划生产数量"
              rules={[
                { required: true, message: '请输入计划产量' },
                { type: 'number', min: 1, message: '计划产量至少为 1' },
              ]}
            >
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="requestDate" label="需求交期">
              <DatePicker style={{ width: '100%' }} placeholder="选择计划完工日期" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写工艺注意事项或客户要求" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
