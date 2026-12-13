'use client';

import React, { useEffect, useState } from 'react';
import { Button, Form, Input, Modal, Select, Space, message } from 'antd';
import { CodeOutlined, FileTextOutlined, FormatPainterOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  HTML_REPORT_TEMPLATE,
  JSON_TABLE_TEMPLATE,
  REPORT_FILE_STATUS_OPTIONS,
  ReportFileRecord,
} from './types';

interface Props {
  open: boolean;
  editing: ReportFileRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const FileEditModal: React.FC<Props> = ({ open, editing, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        status: editing.status,
        remark: editing.remark || '',
        content: editing.content || '',
      });
    } else {
      form.setFieldsValue({
        status: 'ENABLE',
        content: JSON_TABLE_TEMPLATE,
      });
    }
  }, [open, editing, form]);

  const handleFormatJson = () => {
    const raw = form.getFieldValue('content');
    if (!raw?.trim()) return;
    try {
      const parsed = JSON.parse(raw);
      form.setFieldsValue({ content: JSON.stringify(parsed, null, 2) });
      message.success('JSON 格式化成功');
    } catch {
      message.warning('当前内容不是标准 JSON（若是 HTML/XML 模板可忽略此操作）');
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = {
        name: values.name.trim(),
        content: values.content,
        remark: values.remark?.trim() || null,
        status: values.status || 'ENABLE',
      };
      if (editing) {
        await axiosInstance.put(`/report/file/${editing.id}`, payload);
        message.success('更新报表文件成功');
      } else {
        await axiosInstance.post('/report/file', payload);
        message.success('创建报表文件成功');
      }
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存报表文件失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal forceRender title={editing ? '编辑报表模板文件' : '新建报表模板文件'} open={open} onCancel={onClose} onOk={handleOk} confirmLoading={submitting} width={760}>
      <Form form={form} layout="vertical">
        <Space style={{ width: '100%' }} size={16} align="start">
          <Form.Item name="name" label="报表文件名称（唯一）" style={{ width: 460 }} rules={[{ required: true, message: '请输入报表名称' }, { max: 128 }]}>
            <Input placeholder="例如：monthly-sales-report.json" />
          </Form.Item>
          <Form.Item name="status" label="状态" style={{ width: 220 }} rules={[{ required: true }]}>
            <Select options={REPORT_FILE_STATUS_OPTIONS} />
          </Form.Item>
        </Space>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500 }]}>
          <Input placeholder="选填：说明报表适用业务与数据来源" />
        </Form.Item>
        <Form.Item
          name="content"
          label={
            <Space wrap>
              <span>模板设计配置内容（支持 JSON 表格 / HTML / XML）</span>
              <Button size="small" icon={<CodeOutlined />} onClick={() => form.setFieldsValue({ content: JSON_TABLE_TEMPLATE })}>
                插入 JSON 表格模板
              </Button>
              <Button size="small" icon={<FileTextOutlined />} onClick={() => form.setFieldsValue({ content: HTML_REPORT_TEMPLATE })}>
                插入 HTML 打印模板
              </Button>
              <Button size="small" icon={<FormatPainterOutlined />} onClick={handleFormatJson}>
                格式化 JSON
              </Button>
            </Space>
          }
          rules={[{ required: true, message: '请输入报表模板内容' }]}
        >
          <Input.TextArea
            rows={12}
            style={{ fontFamily: 'monospace', fontSize: 12 }}
            placeholder="请输入 JSON 表格配置、HTML 报表模板或 XML 定义"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
