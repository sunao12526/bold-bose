'use client';

import React, { useEffect, useState } from 'react';
import { Button, Form, Input, Modal, Select, Space, message } from 'antd';
import { CodeOutlined, FormatPainterOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { DEFAULT_GOVIEW_CONTENT, GOVIEW_STATUS_OPTIONS, GoViewProjectRecord } from './types';

interface Props {
  open: boolean;
  editing: GoViewProjectRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ProjectEditModal: React.FC<Props> = ({ open, editing, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      let prettyContent = editing.content || '';
      if (prettyContent.trim()) {
        try {
          prettyContent = JSON.stringify(JSON.parse(prettyContent), null, 2);
        } catch {
          // 保留原字符串
        }
      }
      form.setFieldsValue({
        name: editing.name,
        picUrl: editing.picUrl || '',
        status: editing.status,
        remark: editing.remark || '',
        content: prettyContent,
      });
    } else {
      form.setFieldsValue({
        status: 'ENABLE',
        content: DEFAULT_GOVIEW_CONTENT,
      });
    }
  }, [open, editing, form]);

  const handleFormatJson = () => {
    const raw = form.getFieldValue('content');
    if (!raw?.trim()) {
      message.info('当前配置内容为空');
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      form.setFieldsValue({ content: JSON.stringify(parsed, null, 2) });
      message.success('JSON 格式校验通过并已格式化');
    } catch (e: any) {
      message.error(`JSON 格式有误：${e?.message || '解析失败'}`);
    }
  };

  const handleInsertTemplate = () => {
    form.setFieldsValue({ content: DEFAULT_GOVIEW_CONTENT });
    message.success('已填充标准 GoView 大屏示例配置');
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const rawContent = values.content?.trim() || null;
      if (rawContent) {
        try {
          JSON.parse(rawContent);
        } catch {
          message.error('大屏 JSON 配置格式有误，请修正后再保存');
          return;
        }
      }
      setSubmitting(true);
      const basePayload = {
        name: values.name.trim(),
        picUrl: values.picUrl?.trim() || null,
        content: rawContent,
        status: values.status || 'ENABLE',
        remark: values.remark?.trim() || null,
      };
      if (editing) {
        await axiosInstance.put('/report/go-view/project/update', {
          id: editing.id,
          ...basePayload,
        });
        message.success('更新 GoView 大屏项目成功');
      } else {
        await axiosInstance.post('/report/go-view/project/create', basePayload);
        message.success('创建 GoView 大屏项目成功');
      }
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存大屏项目失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal forceRender title={editing ? '编辑 GoView 大屏项目' : '新建 GoView 大屏项目'} open={open} onCancel={onClose} onOk={handleOk} confirmLoading={submitting} width={740}>
      <Form form={form} layout="vertical">
        <Space style={{ width: '100%' }} size={16} align="start">
          <Form.Item name="name" label="大屏项目名称" style={{ width: 430 }} rules={[{ required: true, message: '请输入项目名称' }, { max: 100 }]}>
            <Input placeholder="例如：实时运营监控大屏" />
          </Form.Item>
          <Form.Item name="status" label="发布状态" style={{ width: 230 }} rules={[{ required: true }]}>
            <Select options={GOVIEW_STATUS_OPTIONS} />
          </Form.Item>
        </Space>
        <Form.Item name="picUrl" label="预览封面图 URL（可选）" rules={[{ max: 500 }]}>
          <Input placeholder="https://example.com/dashboard-cover.png" />
        </Form.Item>
        <Form.Item name="remark" label="项目备注" rules={[{ max: 500 }]}>
          <Input.TextArea rows={2} placeholder="选填：大屏业务说明与数据更新频率" />
        </Form.Item>
        <Form.Item
          label={
            <Space>
              <span>大屏 JSON 设计配置（content）</span>
              <Button size="small" icon={<FormatPainterOutlined />} onClick={handleFormatJson}>校验并格式化</Button>
              <Button size="small" icon={<CodeOutlined />} onClick={handleInsertTemplate}>填充示例 JSON</Button>
            </Space>
          }
          name="content"
        >
          <Input.TextArea
            rows={10}
            style={{ fontFamily: 'monospace', fontSize: 12 }}
            placeholder='{"editCanvasConfig": {"width": 1920, "height": 1080}, "componentList": []}'
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
