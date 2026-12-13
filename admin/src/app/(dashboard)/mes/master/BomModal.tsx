'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MesItem, MesProductBom } from './types';

interface Props {
  open: boolean;
  productItemId?: number;
  editing: MesProductBom | null;
  items: MesItem[];
  onClose: () => void;
  onSuccess: () => void;
}

export const BomModal: React.FC<Props> = ({
  open,
  productItemId,
  editing,
  items,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const materialOptions = useMemo(
    () =>
      items
        .filter((it) => it.id !== productItemId)
        .map((it) => ({
          value: it.id,
          label: `${it.name} (${it.code})${it.spec ? ` · ${it.spec}` : ''}`,
          unit: it.unit,
        })),
    [items, productItemId],
  );

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      editing
        ? {
            materialItemId: editing.materialItemId,
            quantity: editing.quantity,
            unit: editing.unit || '件',
            remark: editing.remark ?? '',
          }
        : {
            quantity: 1,
            unit: '件',
            remark: '',
          },
    );
  }, [open, editing, form]);

  const handleMaterialChange = (val: number) => {
    const matched = items.find((i) => i.id === val);
    if (matched?.unit) {
      form.setFieldValue('unit', matched.unit);
    }
  };

  const handleOk = async () => {
    if (!productItemId) {
      message.warning('请先选择目标成品/产品');
      return;
    }
    try {
      const values = await form.validateFields();
      if (Number(values.materialItemId) === productItemId) {
        message.error('成品与 BOM 子物料不能为同一物料');
        return;
      }
      const payload = {
        productItemId,
        materialItemId: Number(values.materialItemId),
        quantity: Number(values.quantity),
        unit: values.unit?.trim() || '件',
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      setSaving(true);
      await axiosInstance.post('/mes/bom', payload);
      message.success(editing ? 'BOM 项用量已更新' : 'BOM 项已配置');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存 BOM 项失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '更新 BOM 子物料用量' : '新增 BOM 子物料'}
      open={open}
      width={540}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="materialItemId"
          label="子物料"
          rules={[{ required: true, message: '请选择子物料' }]}
        >
          <Select
            showSearch
            disabled={Boolean(editing)}
            optionFilterProp="label"
            placeholder="请选择构成该产品的子物料"
            options={materialOptions}
            onChange={handleMaterialChange}
          />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="quantity"
              label="单件用量"
              rules={[
                { required: true, message: '请输入单件用量' },
                { type: 'number', min: 0.0001, message: '用量必须大于 0' },
              ]}
            >
              <InputNumber min={0.0001} step={0.1} precision={4} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="unit"
              label="用量单位"
              rules={[
                { required: true, message: '请输入单位' },
                { max: 32, message: '最多 32 个字符' },
              ]}
            >
              <Input placeholder="例如：件 / 个 / g" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写损耗或装配位置说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
