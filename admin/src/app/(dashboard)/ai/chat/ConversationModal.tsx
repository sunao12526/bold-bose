'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  AiChatConversationRecord,
  AiChatRoleRecord,
  SimpleAiKnowledge,
  SimpleAiModel,
} from './types';

interface Props {
  open: boolean;
  editing: AiChatConversationRecord | null;
  models: SimpleAiModel[];
  roles: AiChatRoleRecord[];
  knowledges: SimpleAiKnowledge[];
  onCancel: () => void;
  onSuccess: (conv: AiChatConversationRecord) => void;
}

export const ConversationModal: React.FC<Props> = ({
  open,
  editing,
  models,
  roles,
  knowledges,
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
        title: editing.title,
        roleId: editing.roleId ?? undefined,
        modelId: editing.modelId ?? undefined,
        knowledgeId: editing.knowledgeId ?? undefined,
        systemMessage: editing.systemMessage ?? '',
        temperature: editing.temperature ?? undefined,
        maxTokens: editing.maxTokens ?? undefined,
        maxContexts: editing.maxContexts,
      });
    } else {
      form.setFieldsValue({ maxContexts: 10 });
    }
  }, [open, editing, form]);

  const handleRoleChange = (roleId?: number) => {
    const role = roles.find((r) => r.id === roleId);
    if (!role) return;
    const patch: Record<string, unknown> = {};
    if (!form.getFieldValue('title')) patch.title = role.name;
    if (role.modelId) patch.modelId = role.modelId;
    if (role.systemMessage) patch.systemMessage = role.systemMessage;
    form.setFieldsValue(patch);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const base = {
        title: values.title?.trim() || undefined,
        roleId: values.roleId ?? null,
        modelId: values.modelId ?? null,
        knowledgeId: values.knowledgeId ?? null,
        systemMessage: values.systemMessage?.trim() || null,
        temperature: values.temperature ?? null,
        maxTokens: values.maxTokens ?? null,
        maxContexts: values.maxContexts ?? 10,
      };
      let res;
      if (editing) {
        res = await axiosInstance.put<AiChatConversationRecord>(
          '/ai/chat/conversation/update-my',
          { id: editing.id, ...base },
        );
        message.success('对话配置已更新');
      } else {
        res = await axiosInstance.post<AiChatConversationRecord>(
          '/ai/chat/conversation/create-my',
          base,
        );
        message.success('新对话已创建');
      }
      onSuccess(res.data);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存对话失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={editing ? `对话设置 (#${editing.id})` : '新建 AI 对话'}
      open={open}
      forceRender
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
      okText={editing ? '保存设置' : '创建对话'}
      cancelText="取消"
      width={620}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item name="title" label="对话标题">
          <Input placeholder="留空则默认使用角色名或“新对话”" maxLength={200} />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="roleId" label="预设 AI 角色（选填）">
              <Select
                allowClear
                placeholder="可选角色模板"
                onChange={handleRoleChange}
                options={roles.map((r) => ({ label: r.name, value: r.id }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="modelId" label="对话模型（选填）">
              <Select
                allowClear
                placeholder="默认自动选用启用对话模型"
                options={models.map((m) => ({ label: `${m.name} (${m.model})`, value: m.id }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="knowledgeId" label="挂载知识库（开启 RAG 检索增强，选填）">
          <Select
            allowClear
            placeholder="不选则进行纯大模型对话"
            options={knowledges.map((k) => ({ label: k.name, value: k.id }))}
          />
        </Form.Item>
        <Form.Item name="systemMessage" label="系统提示词 (System Prompt)">
          <Input.TextArea rows={3} placeholder="可自定义本次会话的系统角色设定" />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="temperature" label="温度 (0~2)">
              <InputNumber min={0} max={2} step={0.1} style={{ width: '100%' }} placeholder="默认" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="maxTokens" label="最大 Token">
              <InputNumber min={1} max={200000} style={{ width: '100%' }} placeholder="默认" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="maxContexts" label="携带历史轮数">
              <InputNumber min={0} max={50} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
