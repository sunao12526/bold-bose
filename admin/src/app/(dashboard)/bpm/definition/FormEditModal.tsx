'use client';

import React, { useEffect, useState } from 'react';
import { Button, Card, Checkbox, Form, Input, Modal, Select, Space, message } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { BpmFormFieldItem, BpmFormRecord, COMMON_STATUS_OPTIONS } from './types';

interface Props {
  open: boolean;
  editing: BpmFormRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

const FIELD_TYPE_OPTIONS = [
  { label: '单行文本', value: 'input' },
  { label: '多行文本', value: 'textarea' },
  { label: '数字输入', value: 'number' },
  { label: '日期选择', value: 'date' },
  { label: '下拉选择', value: 'select' },
];

export const FormEditModal: React.FC<Props> = ({ open, editing, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      const normalizedFields = Array.isArray(editing.fields)
        ? editing.fields.map((f: any) => ({
            key: f?.key || '',
            label: f?.label || '',
            type: f?.type || 'input',
            required: Boolean(f?.required),
            placeholder: f?.placeholder || '',
            optionsText: Array.isArray(f?.options) ? f.options.join(',') : '',
          }))
        : [];
      form.setFieldsValue({
        name: editing.name,
        status: editing.status,
        remark: editing.remark || '',
        confText: JSON.stringify(editing.conf || { labelWidth: 100, layout: 'vertical' }, null, 2),
        fieldsList: normalizedFields,
      });
    } else {
      form.setFieldsValue({
        status: 'ENABLE',
        confText: JSON.stringify({ labelWidth: 100, layout: 'vertical' }, null, 2),
        fieldsList: [{ key: 'reason', label: '申请事由', type: 'textarea', required: true, placeholder: '请输入申请原因', optionsText: '' }],
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      let confObj: Record<string, any> = {};
      if (values.confText?.trim()) {
        try {
          confObj = JSON.parse(values.confText);
        } catch {
          message.error('表单配置 JSON 格式有误，请检查');
          return;
        }
      }
      const fields: BpmFormFieldItem[] = (values.fieldsList || []).map((f: any) => ({
        key: String(f.key || '').trim(),
        label: String(f.label || '').trim(),
        type: f.type || 'input',
        required: Boolean(f.required),
        placeholder: f.placeholder?.trim() || undefined,
        options: f.type === 'select' && f.optionsText
          ? String(f.optionsText).split(',').map((s) => s.trim()).filter(Boolean)
          : undefined,
      }));
      setSubmitting(true);
      const payload = {
        name: values.name.trim(),
        status: values.status || 'ENABLE',
        conf: confObj,
        fields,
        remark: values.remark?.trim() || null,
      };
      if (editing) {
        await axiosInstance.put(`/bpm/form/${editing.id}`, payload);
        message.success('更新动态表单成功');
      } else {
        await axiosInstance.post('/bpm/form', payload);
        message.success('创建动态表单成功');
      }
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存动态表单失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal forceRender title={editing ? '编辑动态表单' : '新增动态表单'} open={open} onCancel={onClose} onOk={handleOk} confirmLoading={submitting} width={760}>
      <Form form={form} layout="vertical">
        <Space style={{ width: '100%' }} size={16} align="start">
          <Form.Item name="name" label="表单名称" style={{ width: 440 }} rules={[{ required: true, message: '请输入表单名称' }, { max: 100 }]}>
            <Input placeholder="如：通用请假申请单" />
          </Form.Item>
          <Form.Item name="status" label="状态" style={{ width: 240 }} rules={[{ required: true }]}>
            <Select options={COMMON_STATUS_OPTIONS} />
          </Form.Item>
        </Space>
        <Form.Item label="动态字段设计（fields）" required>
          <Form.List name="fieldsList">
            {(fields, { add, remove }) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {fields.map(({ key, name, ...rest }) => (
                  <Card key={key} size="small" style={{ background: '#fafafa' }}>
                    <Space wrap align="baseline" style={{ width: '100%' }}>
                      <Form.Item {...rest} name={[name, 'key']} rules={[{ required: true, message: '字段键必填' }]} style={{ marginBottom: 4 }}>
                        <Input placeholder="字段标识(如 days)" style={{ width: 130 }} />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'label']} rules={[{ required: true, message: '标签必填' }]} style={{ marginBottom: 4 }}>
                        <Input placeholder="显示名称(如 请假天数)" style={{ width: 140 }} />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'type']} initialValue="input" style={{ marginBottom: 4 }}>
                        <Select options={FIELD_TYPE_OPTIONS} style={{ width: 110 }} />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'placeholder']} style={{ marginBottom: 4 }}>
                        <Input placeholder="输入提示" style={{ width: 130 }} />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'optionsText']} style={{ marginBottom: 4 }}>
                        <Input placeholder="下拉选项(逗号分隔)" style={{ width: 145 }} />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'required']} valuePropName="checked" style={{ marginBottom: 4 }}>
                        <Checkbox>必填</Checkbox>
                      </Form.Item>
                      <Button type="text" danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} />
                    </Space>
                  </Card>
                ))}
                <Button type="dashed" onClick={() => add({ key: '', label: '', type: 'input', required: false })} block icon={<PlusOutlined />}>
                  添加表单字段
                </Button>
              </div>
            )}
          </Form.List>
        </Form.Item>
        <Form.Item name="confText" label="表单全局配置（conf JSON）">
          <Input.TextArea rows={3} style={{ fontFamily: 'monospace', fontSize: 12 }} placeholder='{"labelWidth": 100, "layout": "vertical"}' />
        </Form.Item>
        <Form.Item name="remark" label="备注" rules={[{ max: 500 }]}>
          <Input.TextArea rows={2} placeholder="选填：表单用途说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
