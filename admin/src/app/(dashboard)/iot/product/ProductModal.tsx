'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  DEVICE_TYPE_OPTIONS,
  IotProduct,
  IotProductCategory,
  NET_TYPE_OPTIONS,
  PROTOCOL_OPTIONS,
} from './types';

interface Props {
  open: boolean;
  editing: IotProduct | null;
  categories: IotProductCategory[];
  onClose: () => void;
  onSuccess: () => void;
}

export const ProductModal: React.FC<Props> = ({ open, editing, categories, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      editing
        ? {
            name: editing.name,
            categoryId: editing.categoryId,
            deviceType: editing.deviceType,
            netType: editing.netType,
            protocolType: editing.protocolType,
            picUrl: editing.picUrl ?? '',
            description: editing.description ?? '',
          }
        : {
            deviceType: 0,
            netType: 0,
            protocolType: 'MQTT',
            picUrl: '',
            description: '',
          },
    );
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name.trim(),
        categoryId: Number(values.categoryId),
        deviceType: values.deviceType ?? 0,
        netType: values.netType ?? 0,
        protocolType: values.protocolType || 'MQTT',
        picUrl: values.picUrl?.trim() ? values.picUrl.trim() : null,
        description: values.description?.trim() ? values.description.trim() : null,
      };
      setSaving(true);
      if (editing) await axiosInstance.put(`/iot/product/${editing.id}`, payload);
      else await axiosInstance.post('/iot/product', payload);
      message.success(editing ? '产品信息已更新' : '产品创建成功（已自动生成 ProductKey）');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存产品失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑 IoT 产品' : '新增 IoT 产品'}
      open={open}
      width={620}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="产品名称" rules={[{ required: true, message: '请输入产品名称' }, { max: 128, message: '最多 128 个字符' }]}>
              <Input placeholder="例如：智能温湿度采集器" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="categoryId" label="所属产品分类" rules={[{ required: true, message: '请选择产品分类' }]}>
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择分类"
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="deviceType" label="节点类型">
              <Select options={DEVICE_TYPE_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="netType" label="联网方式">
              <Select options={NET_TYPE_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="protocolType" label="接入协议">
              <Select options={PROTOCOL_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="picUrl" label="产品图片 URL" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input placeholder="可选，输入产品图标/图片链接" />
        </Form.Item>
        <Form.Item name="description" label="产品描述" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="可选填写产品用途与规格说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
