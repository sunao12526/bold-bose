'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, ITEM_OR_PROD_OPTIONS, MesItem } from './types';

interface Props {
  open: boolean;
  editing: MesItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ItemModal: React.FC<Props> = ({ open, editing, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      editing
        ? {
            code: editing.code,
            name: editing.name,
            spec: editing.spec ?? '',
            unit: editing.unit || '件',
            itemOrProd: editing.itemOrProd || 'ITEM',
            status: editing.status || 'ENABLE',
            remark: editing.remark ?? '',
          }
        : {
            unit: '件',
            itemOrProd: 'ITEM',
            status: 'ENABLE',
            spec: '',
            remark: '',
          },
    );
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        code: values.code.trim(),
        name: values.name.trim(),
        spec: values.spec?.trim() ? values.spec.trim() : null,
        unit: values.unit?.trim() || '件',
        itemOrProd: values.itemOrProd || 'ITEM',
        status: values.status || 'ENABLE',
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/mes/item/${editing.id}`, payload);
      } else {
        await axiosInstance.post('/mes/item', payload);
      }
      message.success(editing ? '物料信息已更新' : '物料已创建');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存物料失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑物料 / 产品' : '新增物料 / 产品'}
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
              label="物料编码"
              rules={[
                { required: true, message: '请输入物料编码' },
                { max: 64, message: '最多 64 个字符' },
              ]}
            >
              <Input placeholder="例如：MAT-001 或 PRD-001" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="name"
              label="物料名称"
              rules={[
                { required: true, message: '请输入物料名称' },
                { max: 128, message: '最多 128 个字符' },
              ]}
            >
              <Input placeholder="例如：主控电路板 / 智能控制器" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="itemOrProd"
              label="物料类型"
              rules={[{ required: true, message: '请选择类型' }]}
            >
              <Select options={ITEM_OR_PROD_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="unit"
              label="计量单位"
              rules={[
                { required: true, message: '请输入计量单位' },
                { max: 32, message: '最多 32 个字符' },
              ]}
            >
              <Input placeholder="如：件 / 个 / kg / m" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="status" label="状态" rules={[{ required: true, message: '请选择状态' }]}>
              <Select options={COMMON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="spec" label="规格型号" rules={[{ max: 128, message: '最多 128 个字符' }]}>
          <Input placeholder="例如：120mm × 80mm / 24V DC" />
        </Form.Item>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写采购或制造说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
