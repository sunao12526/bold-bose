'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Radio, Row, Select, Switch } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { AiChatRoleRecord, SimpleAiModel } from './types';

interface Props {
  open: boolean;
  editing: AiChatRoleRecord | null;
  models: SimpleAiModel[];
  onCancel: () => void;
  onSuccess: () => void;
}

export const RoleModal: React.FC<Props> = ({
  open,
  editing,
  models,
  onCancel,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        modelId: editing.modelId ?? undefined,
        category: editing.category ?? '',
        avatar: editing.avatar ?? '',
        sort: editing.sort,
        description: editing.description ?? '',
        systemMessage: editing.systemMessage ?? '',
        publicStatus: editing.publicStatus,
        status: editing.status,
      });
    } else {
      form.setFieldsValue({
        sort: 0,
        publicStatus: true,
        status: 'ENABLE',
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = {
        name: values.name.trim(),
        modelId: values.modelId ?? null,
        category: values.category?.trim() || null,
        avatar: values.avatar?.trim() || null,
        sort: values.sort ?? 0,
        description: values.description?.trim() || null,
        systemMessage: values.systemMessage?.trim() || null,
        publicStatus: !!values.publicStatus,
        status: values.status,
      };
      if (editing) {
        await axiosInstance.put(`/ai/chat/role/${editing.id}`, payload);
        message.success('聊天角色更新成功');
      } else {
        await axiosInstance.post('/ai/chat/role', payload);
        message.success('聊天角色创建成功');
      }
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存聊天角色失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑 AI 角色 (#${editing.id})` : '新增 AI 角色'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={640}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="角色名称" rules={[{ required: true, message: '请输入角色名称' }]}>
              <Input placeholder="如：前端架构师 / 医疗研发顾问" maxLength={100} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="category" label="角色分类">
              <Input placeholder="如：编程研发、文案写作、客服助手" maxLength={64} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="modelId" label="默认绑定模型（选填）">
              <Select
                allowClear
                placeholder="不选则使用系统默认对话模型"
                options={models.map((m) => ({
                  label: `${m.name} (${m.model})`,
                  value: m.id,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="avatar" label="头像 URL（选填）">
              <Input placeholder="https://..." maxLength={500} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="description" label="角色简介">
          <Input placeholder="简短描述该角色的适用场景" maxLength={500} />
        </Form.Item>
        <Form.Item name="systemMessage" label="系统提示词 (System Prompt)">
          <Input.TextArea rows={4} placeholder="例如：你是一位资深架构师，请用严谨、结构化的中文回答问题..." />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="sort" label="排序值">
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="publicStatus" label="公开角色" valuePropName="checked">
              <Switch checkedChildren="公开" unCheckedChildren="私有" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="status" label="状态" rules={[{ required: true }]}>
              <Radio.Group options={[{ label: '启用', value: 'ENABLE' }, { label: '停用', value: 'DISABLE' }]} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
