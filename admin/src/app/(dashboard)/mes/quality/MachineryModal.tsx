'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MACHINERY_STATUS_OPTIONS, MesMachinery, SimpleWorkshop } from './types';

interface Props {
  open: boolean;
  editing: MesMachinery | null;
  workshops: SimpleWorkshop[];
  onClose: () => void;
  onSuccess: () => void;
}

export const MachineryModal: React.FC<Props> = ({
  open,
  editing,
  workshops,
  onClose,
  onSuccess,
}) => {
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
            brand: editing.brand ?? '',
            spec: editing.spec ?? '',
            workshopId: editing.workshopId ?? undefined,
            status: editing.status ?? 1,
            remark: editing.remark ?? '',
          }
        : {
            status: 1,
            brand: '',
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
        brand: values.brand?.trim() ? values.brand.trim() : null,
        spec: values.spec?.trim() ? values.spec.trim() : null,
        workshopId: values.workshopId ? Number(values.workshopId) : null,
        status: Number(values.status ?? 1),
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/mes/machinery/${editing.id}`, payload);
      } else {
        await axiosInstance.post('/mes/machinery', payload);
      }
      message.success(editing ? '设备信息已更新' : '设备已登记入台账');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存设备信息失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑生产设备' : '新增生产设备'}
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
              label="设备编码"
              rules={[
                { required: true, message: '请输入设备编码' },
                { max: 64, message: '最多 64 个字符' },
              ]}
            >
              <Input placeholder="例如：EQ-SMT-01" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="name"
              label="设备名称"
              rules={[
                { required: true, message: '请输入设备名称' },
                { max: 100, message: '最多 100 个字符' },
              ]}
            >
              <Input placeholder="例如：高速贴片机" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="brand" label="设备品牌" rules={[{ max: 64, message: '最多 64 个字符' }]}>
              <Input placeholder="例如：西门子 / 松下" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="spec" label="型号规格" rules={[{ max: 128, message: '最多 128 个字符' }]}>
              <Input placeholder="例如：NPM-DX" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="workshopId" label="安装车间">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="请选择所属车间"
                options={workshops.map((w) => ({ value: w.id, label: `${w.name} (${w.code})` }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="status" label="运行状态" rules={[{ required: true, message: '请选择状态' }]}>
              <Select options={MACHINERY_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写点检周期、维保要求等" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
