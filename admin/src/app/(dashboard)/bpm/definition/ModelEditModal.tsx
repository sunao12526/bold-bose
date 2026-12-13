'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, Select, Space, message } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  BpmCategorySimple,
  BpmFormRecord,
  BpmModelRecord,
  COMMON_STATUS_OPTIONS,
  SimpleRoleOption,
  SimpleUserOption,
} from './types';
import { NodeListEditor } from './NodeListEditor';

interface Props {
  open: boolean;
  editing: BpmModelRecord | null;
  categories: BpmCategorySimple[];
  forms: BpmFormRecord[];
  users: SimpleUserOption[];
  roles: SimpleRoleOption[];
  onClose: () => void;
  onSuccess: () => void;
}

export const ModelEditModal: React.FC<Props> = ({
  open, editing, categories, forms, users, roles, onClose, onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      const normalizedNodes = (Array.isArray(editing.nodes) ? editing.nodes : []).map((n) => ({
        nodeKey: n.nodeKey,
        name: n.name,
        type: n.type || 'APPROVE',
        approveType: n.approveType || 'OR',
        assigneeType: n.assigneeType || 'USER',
        assigneeIds: Array.isArray(n.assigneeIds) ? n.assigneeIds.map((id) => String(id)) : [],
      }));
      form.setFieldsValue({
        key: editing.key,
        name: editing.name,
        categoryCode: editing.categoryCode,
        formId: editing.formId ?? undefined,
        description: editing.description || '',
        status: editing.status,
        nodes: normalizedNodes.length > 0 ? normalizedNodes : [{
          nodeKey: 'approve_1', name: '主管审批', type: 'APPROVE', approveType: 'OR', assigneeType: 'USER', assigneeIds: ['1'],
        }],
      });
    } else {
      form.setFieldsValue({
        status: 'ENABLE',
        categoryCode: categories[0]?.code,
        nodes: [
          {
            nodeKey: 'approve_1',
            name: '直属主管审批',
            type: 'APPROVE',
            approveType: 'OR',
            assigneeType: 'USER',
            assigneeIds: users[0] ? [String(users[0].id)] : ['1'],
          },
        ],
      });
    }
  }, [open, editing, categories, users, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const nodes = (values.nodes || []).map((n: any) => {
        const assigneeIds = n.assigneeType === 'DEPT_LEADER'
          ? []
          : (n.assigneeIds || [])
              .map((v: any) => Number(v))
              .filter((num: number) => Number.isInteger(num) && num > 0);
        return {
          nodeKey: String(n.nodeKey).trim(),
          name: String(n.name).trim(),
          type: n.type || 'APPROVE',
          approveType: n.approveType || 'OR',
          assigneeType: n.assigneeType || 'USER',
          assigneeIds,
        };
      });
      setSubmitting(true);
      const payload = {
        key: values.key.trim(),
        name: values.name.trim(),
        categoryCode: values.categoryCode,
        formId: values.formId ? Number(values.formId) : null,
        description: values.description?.trim() || null,
        status: values.status || 'ENABLE',
        nodes,
      };
      if (editing) {
        await axiosInstance.put(`/bpm/model/${editing.id}`, payload);
        message.success('更新流程模型成功');
      } else {
        await axiosInstance.post('/bpm/model', payload);
        message.success('创建流程模型成功');
      }
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存流程模型失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal forceRender title={editing ? '编辑流程模型' : '新增流程模型'} open={open} onCancel={onClose} onOk={handleOk} confirmLoading={submitting} width={780}>
      <Form form={form} layout="vertical">
        <Space style={{ width: '100%' }} size={16} align="start">
          <Form.Item name="key" label="流程标识（key）" style={{ width: 350 }} rules={[{ required: true, message: '请输入流程标识' }, { max: 64 }]}>
            <Input placeholder="如 oa_leave（唯一）" disabled={Boolean(editing)} />
          </Form.Item>
          <Form.Item name="name" label="流程名称" style={{ width: 360 }} rules={[{ required: true, message: '请输入流程名称' }, { max: 100 }]}>
            <Input placeholder="如 请假审批流程" />
          </Form.Item>
        </Space>
        <Space style={{ width: '100%' }} size={16} align="start">
          <Form.Item name="categoryCode" label="流程分类" style={{ width: 240 }} rules={[{ required: true, message: '请选择流程分类' }]}>
            <Select placeholder="选择流程分类" options={categories.map((c) => ({ label: `${c.name} (${c.code})`, value: c.code }))} />
          </Form.Item>
          <Form.Item name="formId" label="关联动态表单（可选）" style={{ width: 280 }}>
            <Select allowClear placeholder="不绑定或选择已有表单" options={forms.map((f) => ({ label: `${f.name} (#${f.id})`, value: f.id }))} />
          </Form.Item>
          <Form.Item name="status" label="状态" style={{ width: 170 }} rules={[{ required: true }]}>
            <Select options={COMMON_STATUS_OPTIONS} />
          </Form.Item>
        </Space>
        <Form.Item name="description" label="流程说明" rules={[{ max: 500 }]}>
          <Input.TextArea rows={2} placeholder="选填：描述流程适用场景" />
        </Form.Item>
        <Form.Item label="审批与抄送节点配置（按顺序流转）" required>
          <NodeListEditor form={form} users={users} roles={roles} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
