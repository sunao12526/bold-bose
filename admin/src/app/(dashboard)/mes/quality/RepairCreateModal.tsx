'use client';

import React, { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MesMachinery } from './types';

interface Props {
  open: boolean;
  defaultMachineryId?: number;
  machineries: MesMachinery[];
  onClose: () => void;
  onSuccess: () => void;
}

export const RepairCreateModal: React.FC<Props> = ({
  open,
  defaultMachineryId,
  machineries,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      code: '',
      machineryId: defaultMachineryId,
      faultDesc: '',
    });
  }, [open, defaultMachineryId, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload: Record<string, any> = {
        machineryId: Number(values.machineryId),
        faultDesc: values.faultDesc.trim(),
      };
      if (values.code?.trim()) {
        payload.code = values.code.trim();
      }
      setSaving(true);
      await axiosInstance.post('/mes/repair', payload);
      message.success('设备故障已报修，设备状态已自动置为「维修中」');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交设备报修失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="提交设备故障报修"
      open={open}
      width={540}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="code"
          label="维修单号（选填）"
          rules={[{ max: 64, message: '最多 64 个字符' }]}
        >
          <Input placeholder="留空将自动生成 WX 维修单号" />
        </Form.Item>
        <Form.Item
          name="machineryId"
          label="故障设备"
          rules={[{ required: true, message: '请选择故障设备' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择需要报修的生产设备"
            options={machineries.map((m) => ({
              value: m.id,
              label: `${m.name} (${m.code})`,
            }))}
          />
        </Form.Item>
        <Form.Item
          name="faultDesc"
          label="故障现象描述"
          rules={[{ required: true, message: '请描述设备故障现象' }]}
        >
          <Input.TextArea rows={3} placeholder="请详细描述故障部位、报错代码或停机现象" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
