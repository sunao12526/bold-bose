'use client';

import React, { useEffect, useState } from 'react';
import { App, Button, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { DATA_TYPE_OPTIONS, IotThingModel, THING_MODEL_TYPE_OPTIONS } from './types';

interface Props {
  open: boolean;
  productId: number;
  editing: IotThingModel | null;
  onClose: () => void;
  onSuccess: () => void;
}

const SAMPLE_PROP = JSON.stringify({ min: 0, max: 100, unit: '℃', accessMode: 'r' }, null, 2);

export const ThingModelModal: React.FC<Props> = ({ open, productId, editing, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      editing
        ? {
            type: editing.type,
            name: editing.name,
            identifier: editing.identifier,
            dataType: editing.dataType || 'int',
            propertyJson: JSON.stringify(editing.property ?? {}, null, 2),
            description: editing.description ?? '',
          }
        : {
            type: 1,
            dataType: 'int',
            propertyJson: '{}',
            description: '',
          },
    );
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      let propertyObj: Record<string, any> = {};
      const rawJson = (values.propertyJson || '').trim();
      if (rawJson) {
        try {
          const parsed = JSON.parse(rawJson);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            message.error('属性规格必须是 JSON 对象格式（如 {"unit":"℃"}）');
            return;
          }
          propertyObj = parsed;
        } catch {
          message.error('属性规格 JSON 格式不合法，请检查');
          return;
        }
      }

      const basePayload = {
        identifier: values.identifier.trim(),
        name: values.name.trim(),
        type: values.type ?? 1,
        dataType: values.dataType || 'int',
        property: propertyObj,
        description: values.description?.trim() ? values.description.trim() : null,
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/iot/thing-model/${editing.id}`, basePayload);
      } else {
        await axiosInstance.post('/iot/thing-model', { ...basePayload, productId });
      }
      message.success(editing ? '物模型功能点已更新' : '物模型功能点已创建');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存物模型失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑物模型功能点' : '新增物模型功能点'}
      open={open}
      width={600}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="type" label="功能类型" rules={[{ required: true, message: '请选择功能类型' }]}>
              <Select options={THING_MODEL_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="dataType" label="数据类型" rules={[{ required: true, message: '请选择数据类型' }]}>
              <Select options={DATA_TYPE_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="功能名称" rules={[{ required: true, message: '请输入功能名称' }, { max: 100, message: '最多 100 个字符' }]}>
              <Input placeholder="例如：当前温度" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="identifier" label="标识符 (Identifier)" rules={[{ required: true, message: '请输入标识符' }, { max: 64, message: '最多 64 个字符' }]}>
              <Input placeholder="例如：temperature" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="propertyJson"
          label={
            <span>
              规格参数 (JSON)&nbsp;
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => form.setFieldValue('propertyJson', SAMPLE_PROP)}>
                填入属性示例
              </Button>
            </span>
          }
          extra="支持 min、max、unit、accessMode(r/rw) 或自定义服务/事件参数定义"
        >
          <Input.TextArea rows={4} style={{ fontFamily: 'monospace' }} placeholder='{"min": 0, "max": 100, "unit": "℃", "accessMode": "r"}' />
        </Form.Item>
        <Form.Item name="description" label="功能描述" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写功能点描述" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
