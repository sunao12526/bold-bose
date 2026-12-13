'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { IotDevice, IotDeviceGroup, SimpleProduct } from './types';

interface Props {
  open: boolean;
  editing: IotDevice | null;
  products: SimpleProduct[];
  groups: IotDeviceGroup[];
  onClose: () => void;
  onSuccess: () => void;
}

export const DeviceModal: React.FC<Props> = ({ open, editing, products, groups, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      editing
        ? {
            productId: editing.productId,
            deviceName: editing.deviceName,
            nickname: editing.nickname ?? '',
            groupId: editing.groupId ?? undefined,
            latitude: editing.latitude ?? undefined,
            longitude: editing.longitude ?? undefined,
          }
        : {
            nickname: '',
          },
    );
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const basePayload = {
        deviceName: values.deviceName.trim(),
        nickname: values.nickname?.trim() ? values.nickname.trim() : null,
        groupId: values.groupId != null ? Number(values.groupId) : null,
        latitude: values.latitude != null ? Number(values.latitude) : null,
        longitude: values.longitude != null ? Number(values.longitude) : null,
      };
      setSaving(true);
      if (editing) {
        // 后端 UpdateIotDeviceSchema 省略了 productId，更新时不传 productId
        await axiosInstance.put(`/iot/device/${editing.id}`, basePayload);
      } else {
        await axiosInstance.post('/iot/device', {
          ...basePayload,
          productId: Number(values.productId),
        });
      }
      message.success(editing ? '设备信息已更新' : '设备注册成功（已自动生成 DeviceSecret）');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存设备失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑 IoT 设备' : '注册 IoT 设备'}
      open={open}
      width={600}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="productId" label="所属产品" rules={[{ required: true, message: '请选择所属产品' }]}>
              <Select
                disabled={!!editing}
                showSearch
                optionFilterProp="label"
                placeholder="请选择产品"
                options={products.map((p) => ({ value: p.id, label: `${p.name} (${p.productKey})` }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="groupId" label="所属分组">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="可选，不选则不分组"
                options={groups.map((g) => ({ value: g.id, label: g.name }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="deviceName" label="设备标识 (DeviceName)" rules={[{ required: true, message: '请输入设备标识' }, { max: 100, message: '最多 100 个字符' }]}>
              <Input placeholder="例如：sensor_01" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="nickname" label="设备备注名称" rules={[{ max: 100, message: '最多 100 个字符' }]}>
              <Input placeholder="可选，例如：一号冷库温湿度计" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="longitude" label="经度 (Longitude)">
              <InputNumber min={-180} max={180} step={0.0001} style={{ width: '100%' }} placeholder="可选，如 116.4074" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="latitude" label="纬度 (Latitude)">
              <InputNumber min={-90} max={90} step={0.0001} style={{ width: '100%' }} placeholder="可选，如 39.9042" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
