'use client';

import React, { useEffect, useState } from 'react';
import { DatePicker, Divider, Form, Input, InputNumber, Modal, Select, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import type { BpmFormFieldItem, BpmFormRecord, BpmModelRecord } from '../definition/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const StartInstanceModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [models, setModels] = useState<BpmModelRecord[]>([]);
  const [formFields, setFormFields] = useState<BpmFormFieldItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ formVariablesJson: '{}' });
    setFormFields([]);
    axiosInstance
      .get<{ items: BpmModelRecord[] }>('/bpm/model', { params: { page: 1, pageSize: 100, status: 'ENABLE' } })
      .then((res) => {
        const deployed = (res.data?.items || []).filter((m) => m.deployed);
        setModels(deployed);
      })
      .catch(() => setModels([]));
  }, [open, form]);

  const handleModelChange = async (modelKey: string) => {
    setFormFields([]);
    const model = models.find((m) => m.key === modelKey);
    if (!model) return;
    if (!form.getFieldValue('name')) {
      form.setFieldsValue({ name: `${model.name}-${dayjs().format('MMDD-HHmm')}` });
    }
    if (model.formId) {
      try {
        const res = await axiosInstance.get<BpmFormRecord>(`/bpm/form/${model.formId}`);
        if (Array.isArray(res.data?.fields)) {
          setFormFields(res.data.fields as BpmFormFieldItem[]);
        }
      } catch {
        setFormFields([]);
      }
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      let formVariables: Record<string, any> = {};
      if (formFields.length > 0) {
        for (const f of formFields) {
          const val = values.dynamic?.[f.key];
          if (val !== undefined && val !== '') {
            formVariables[f.key] = dayjs.isDayjs(val) ? val.format('YYYY-MM-DD') : val;
          }
        }
      } else if (values.formVariablesJson?.trim()) {
        try {
          formVariables = JSON.parse(values.formVariablesJson);
        } catch {
          message.error('表单变量 JSON 格式有误');
          return;
        }
      }
      setSubmitting(true);
      const payload: Record<string, any> = { modelKey: values.modelKey, formVariables };
      if (values.name?.trim()) payload.name = values.name.trim();
      if (values.businessKey?.trim()) payload.businessKey = values.businessKey.trim();

      await axiosInstance.post('/bpm/process-instance/create', payload);
      message.success('发起流程成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '发起流程失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal forceRender title="发起流程审批" open={open} onCancel={onClose} onOk={handleOk} confirmLoading={submitting} width={600}>
      <Form form={form} layout="vertical">
        <Form.Item name="modelKey" label="选择已部署流程模型" rules={[{ required: true, message: '请选择要发起的流程模型' }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="仅展示已启用且已部署的流程模型"
            onChange={handleModelChange}
            options={models.map((m) => ({ label: `${m.name} (${m.key} · v${m.version})`, value: m.key }))}
          />
        </Form.Item>
        <Form.Item name="name" label="流程实例标题" rules={[{ max: 128 }]}>
          <Input placeholder="留空则默认使用流程模型名称" />
        </Form.Item>
        <Form.Item name="businessKey" label="关联业务标识（可选）" rules={[{ max: 100 }]}>
          <Input placeholder="例如：CONTRACT_2026001" />
        </Form.Item>

        {formFields.length > 0 ? (
          <>
            <Divider orientation="left" plain style={{ margin: '8px 0 12px' }}>动态表单填写</Divider>
            {formFields.map((f) => (
              <Form.Item
                key={f.key}
                name={['dynamic', f.key]}
                label={f.label}
                rules={f.required ? [{ required: true, message: `请填写${f.label}` }] : undefined}
              >
                {f.type === 'textarea' ? (
                  <Input.TextArea rows={3} placeholder={f.placeholder || `请输入${f.label}`} />
                ) : f.type === 'number' ? (
                  <InputNumber style={{ width: '100%' }} placeholder={f.placeholder || `请输入${f.label}`} />
                ) : f.type === 'date' ? (
                  <DatePicker style={{ width: '100%' }} />
                ) : f.type === 'select' ? (
                  <Select placeholder={f.placeholder || `请选择${f.label}`} options={(f.options || []).map((o) => ({ label: o, value: o }))} />
                ) : (
                  <Input placeholder={f.placeholder || `请输入${f.label}`} />
                )}
              </Form.Item>
            ))}
          </>
        ) : (
          <Form.Item
            name="formVariablesJson"
            label="表单变量（JSON 对象）"
            extra={<Typography.Text type="secondary" style={{ fontSize: 12 }}>未绑定动态表单时可直接填写 JSON 业务参数</Typography.Text>}
          >
            <Input.TextArea rows={4} style={{ fontFamily: 'monospace', fontSize: 12 }} placeholder='{"amount": 5000, "reason": "采购申请"}' />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
