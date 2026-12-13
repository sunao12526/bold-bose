'use client';

import React, { useEffect, useState } from 'react';
import { App, AutoComplete, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  ALERT_LEVEL_OPTIONS,
  COMMON_STATUS_OPTIONS,
  IotAlertConfig,
  OPERATOR_OPTIONS,
  SimpleProduct,
} from './types';

interface Props {
  open: boolean;
  editing: IotAlertConfig | null;
  products: SimpleProduct[];
  onClose: () => void;
  onSuccess: () => void;
}

export const AlertConfigModal: React.FC<Props> = ({ open, editing, products, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [attrOptions, setAttrOptions] = useState<{ value: string; label: string }[]>([]);
  const watchedProductId = Form.useWatch('productId', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      editing
        ? {
            name: editing.name,
            productId: editing.productId,
            identifier: editing.identifier,
            operator: editing.operator,
            threshold: editing.threshold,
            level: editing.level,
            status: editing.status,
            remark: editing.remark ?? '',
          }
        : {
            operator: '>',
            level: 2,
            status: 'ENABLE',
            remark: '',
          },
    );
  }, [open, editing, form]);

  useEffect(() => {
    if (!open || !watchedProductId) {
      setAttrOptions([]);
      return;
    }
    let cancelled = false;
    axiosInstance
      .get('/iot/thing-model/page', { params: { productId: watchedProductId, type: 1, page: 1, pageSize: 100 } })
      .then((res) => {
        if (cancelled) return;
        const list = res.data?.items || [];
        setAttrOptions(list.map((m: any) => ({ value: m.identifier, label: `${m.name} (${m.identifier})` })));
      })
      .catch(() => {
        if (!cancelled) setAttrOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, watchedProductId]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name.trim(),
        productId: Number(values.productId),
        identifier: values.identifier.trim(),
        operator: values.operator,
        threshold: String(values.threshold).trim(),
        level: values.level ?? 2,
        status: values.status || 'ENABLE',
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/iot/alert-config/${editing.id}`, payload);
      else await axiosInstance.post('/iot/alert-config', payload);
      message.success(editing ? '告警规则已更新' : '告警规则已创建');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存告警规则失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑告警规则' : '新增告警规则'}
      open={open}
      width={620}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="规则名称" rules={[{ required: true, message: '请输入规则名称' }, { max: 128, message: '最多 128 个字符' }]}>
              <Input placeholder="例如：高温超限告警" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="productId" label="关联产品" rules={[{ required: true, message: '请选择关联产品' }]}>
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择产品"
                options={products.map((p) => ({ value: p.id, label: `${p.name} (${p.productKey})` }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={10}>
            <Form.Item name="identifier" label="监测属性标识符" rules={[{ required: true, message: '请输入属性标识符' }, { max: 64, message: '最多 64 个字符' }]}>
              <AutoComplete options={attrOptions} placeholder="选择或输入如 temperature" />
            </Form.Item>
          </Col>
          <Col span={7}>
            <Form.Item name="operator" label="比较运算符" rules={[{ required: true, message: '请选择运算符' }]}>
              <Select options={OPERATOR_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={7}>
            <Form.Item name="threshold" label="告警阈值" rules={[{ required: true, message: '请输入阈值' }, { max: 128, message: '最多 128 个字符' }]}>
              <Input placeholder="如 40 或 ERROR" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="level" label="告警级别">
              <Select options={ALERT_LEVEL_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="status" label="规则状态">
              <Select options={COMMON_STATUS_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写处置建议或规则说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
