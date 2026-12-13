'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, MesWorkshop } from './types';

interface Props {
  open: boolean;
  editing: MesWorkshop | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const WorkshopModal: React.FC<Props> = ({ open, editing, onClose, onSuccess }) => {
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
            area: editing.area ?? undefined,
            chargeBy: editing.chargeBy ?? '',
            status: editing.status,
            remark: editing.remark ?? '',
          }
        : {
            status: 'ENABLE',
            chargeBy: '',
            remark: '',
          },
    );
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload: Record<string, any> = {
        code: values.code.trim(),
        name: values.name.trim(),
        chargeBy: values.chargeBy?.trim() ? values.chargeBy.trim() : null,
        status: values.status || 'ENABLE',
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      if (values.area !== undefined && values.area !== null && values.area !== '') {
        payload.area = Number(values.area);
      }
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/mes/workshop/${editing.id}`, payload);
      } else {
        await axiosInstance.post('/mes/workshop', payload);
      }
      message.success(editing ? '车间信息已更新' : '车间已创建');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存车间失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑车间' : '新增车间'}
      open={open}
      width={560}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="code"
              label="车间编码"
              rules={[
                { required: true, message: '请输入车间编码' },
                { max: 64, message: '最多 64 个字符' },
              ]}
            >
              <Input placeholder="例如：WS-01" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="name"
              label="车间名称"
              rules={[
                { required: true, message: '请输入车间名称' },
                { max: 100, message: '最多 100 个字符' },
              ]}
            >
              <Input placeholder="例如：一号总装车间" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="area" label="面积 (㎡)">
              <InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder="如 1200" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="chargeBy"
              label="负责人"
              rules={[{ max: 64, message: '最多 64 个字符' }]}
            >
              <Input placeholder="输入负责人姓名" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="status" label="状态" rules={[{ required: true, message: '请选择状态' }]}>
              <Select options={COMMON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写车间用途或说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
