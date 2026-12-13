'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { SIGN_METHOD_OPTIONS, SimpleProduct } from './types';

interface Props {
  open: boolean;
  products: SimpleProduct[];
  onClose: () => void;
  onSuccess: () => void;
}

export const FirmwareModal: React.FC<Props> = ({ open, products, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      fileSize: 0,
      signMethod: 'MD5',
      signCode: '',
      description: '',
    });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name.trim(),
        productId: Number(values.productId),
        version: values.version.trim(),
        fileUrl: values.fileUrl.trim(),
        fileSize: values.fileSize != null ? Number(values.fileSize) : 0,
        signMethod: values.signMethod || 'MD5',
        signCode: values.signCode?.trim() ? values.signCode.trim() : null,
        description: values.description?.trim() ? values.description.trim() : null,
      };
      setSaving(true);
      await axiosInstance.post('/iot/ota/firmware', payload);
      message.success('OTA 固件登记成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '登记固件失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="新增 / 登记 OTA 固件"
      open={open}
      width={620}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="固件名称" rules={[{ required: true, message: '请输入固件名称' }, { max: 128, message: '最多 128 个字符' }]}>
              <Input placeholder="例如：温湿度节点主控固件" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="productId" label="适用产品" rules={[{ required: true, message: '请选择适用产品' }]}>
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
          <Col span={12}>
            <Form.Item name="version" label="固件版本号" rules={[{ required: true, message: '请输入固件版本号' }, { max: 64, message: '最多 64 个字符' }]}>
              <Input placeholder="例如：v1.2.0" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="fileSize" label="文件大小 (字节 Byte)">
              <InputNumber min={0} precision={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="fileUrl" label="固件包下载地址 (URL)" rules={[{ required: true, message: '请输入固件包 URL' }, { max: 500, message: '最多 500 个字符' }]}>
          <Input placeholder="https://oss.example.com/firmware/sensor-v1.2.0.bin" />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="signMethod" label="签名算法">
              <Select options={SIGN_METHOD_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={16}>
            <Form.Item name="signCode" label="文件校验签名 (SignCode)" rules={[{ max: 128, message: '最多 128 个字符' }]}>
              <Input placeholder="可选，填写固件 MD5/SHA256 摘要" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="description" label="版本更新说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="可选填写该版本修复或优化内容" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
