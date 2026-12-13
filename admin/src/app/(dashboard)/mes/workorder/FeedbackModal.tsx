'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MesWorkOrder, SimpleWorkstation } from './types';

interface Props {
  open: boolean;
  defaultWorkOrderId?: number;
  workOrders: MesWorkOrder[];
  workstations: SimpleWorkstation[];
  onClose: () => void;
  onSuccess: () => void;
}

export const FeedbackModal: React.FC<Props> = ({
  open,
  defaultWorkOrderId,
  workOrders,
  workstations,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const activeWorkOrders = useMemo(
    () => workOrders.filter((wo) => wo.status === 20),
    [workOrders],
  );

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      workOrderId: defaultWorkOrderId,
      quantity: 10,
      qualifiedQty: 10,
      defectQty: 0,
      remark: '',
    });
  }, [open, defaultWorkOrderId, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const quantity = Number(values.quantity);
      const qualifiedQty = Number(values.qualifiedQty);
      const defectQty = Number(values.defectQty ?? 0);
      if (qualifiedQty + defectQty > quantity) {
        message.error('合格数与不良数之和不能超过本次报工总数');
        return;
      }
      const payload = {
        workOrderId: Number(values.workOrderId),
        workstationId: values.workstationId ? Number(values.workstationId) : null,
        quantity,
        qualifiedQty,
        defectQty,
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      setSaving(true);
      await axiosInstance.post('/mes/feedback', payload);
      message.success('生产报工已提交（待审批入账）');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交生产报工失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="生产报工登记"
      open={open}
      width={580}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name="workOrderId"
              label="关联生产工单（仅生产中工单）"
              rules={[{ required: true, message: '请选择生产中工单' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择生产中的工单"
                options={activeWorkOrders.map((wo) => ({
                  value: wo.id,
                  label: `${wo.code} · ${wo.name} (已合格 ${wo.qualifiedQuantity}/${wo.quantity})`,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item name="workstationId" label="报工工作站">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="可选关联工作站"
                options={workstations.map((st) => ({
                  value: st.id,
                  label: `${st.name} (${st.code})`,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="quantity"
              label="本次报工总数"
              rules={[
                { required: true, message: '请输入报工总数' },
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
              label="不良数量"
              rules={[{ type: 'number', min: 0, message: '不能小于 0' }]}
            >
              <InputNumber min={0} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="报工备注" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写班次、不良原因等说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
