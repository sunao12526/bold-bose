'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import {
  SimpleIteration,
  SimpleProject,
  SimpleUser,
  WORK_ITEM_PRIORITY_OPTIONS,
  WORK_ITEM_TYPE_OPTIONS,
} from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  projects: SimpleProject[];
  users: SimpleUser[];
  defaultProjectId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const WorkItemModal: React.FC<Props> = ({
  open,
  projects,
  users,
  defaultProjectId,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [iterations, setIterations] = useState<SimpleIteration[]>([]);

  const loadIterations = useCallback(async (projectId?: number) => {
    if (!projectId) {
      setIterations([]);
      return;
    }
    try {
      const res = await axiosInstance.get('/pms/iteration/list', { params: { projectId } });
      setIterations(Array.isArray(res.data) ? res.data : []);
    } catch {
      setIterations([]);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const initProjectId = defaultProjectId ?? projects[0]?.id;
    form.resetFields();
    form.setFieldsValue({
      projectId: initProjectId,
      type: 2,
      priority: 2,
      estimatedHours: 4,
    });
    loadIterations(initProjectId);
  }, [open, defaultProjectId, projects, form, loadIterations]);

  const handleProjectChange = (pid: number) => {
    form.setFieldValue('iterationId', undefined);
    loadIterations(pid);
  };

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        projectId: Number(v.projectId),
        iterationId: v.iterationId ? Number(v.iterationId) : null,
        type: Number(v.type ?? 2),
        title: v.title.trim(),
        description: v.description?.trim() ? v.description.trim() : null,
        priority: Number(v.priority ?? 2),
        assigneeUserId: v.assigneeUserId ? Number(v.assigneeUserId) : null,
        estimatedHours: Number(v.estimatedHours ?? 0),
        dueDate: v.dueDate ? v.dueDate.format('YYYY-MM-DD') : null,
      };
      setSaving(true);
      await axiosInstance.post('/pms/work-item', payload);
      message.success('工作项创建成功');
      onSuccess();
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建工作项失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="新建工作项（需求 / 任务 / 缺陷）"
      open={open}
      forceRender
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={660}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="projectId"
              label="所属项目"
              rules={[{ required: true, message: '请选择所属项目' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择项目"
                onChange={handleProjectChange}
                options={projects.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${p.code})`,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="iterationId" label="所属迭代">
              <Select
                allowClear
                placeholder="可选：关联到具体迭代"
                options={iterations.map((it) => ({ value: it.id, label: it.name }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="title"
          label="工作项标题"
          rules={[
            { required: true, message: '请输入工作项标题' },
            { max: 200, message: '标题不超过 200 个字符' },
          ]}
        >
          <Input placeholder="简洁描述该需求、任务或缺陷" />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="type" label="工作项类型" rules={[{ required: true }]}>
              <Select options={WORK_ITEM_TYPE_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="priority" label="优先级" rules={[{ required: true }]}>
              <Select options={WORK_ITEM_PRIORITY_OPTIONS} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="estimatedHours" label="预估工时 (小时)">
              <InputNumber min={0} step={0.5} precision={1} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="assigneeUserId" label="指派执行人">
              {users.length > 0 ? (
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="可选：选择指派人"
                  options={users.map((u) => ({
                    value: u.id,
                    label: u.nickname ? `${u.nickname} (${u.username})` : u.username,
                  }))}
                />
              ) : (
                <InputNumber min={1} precision={0} placeholder="用户 ID（可选）" style={{ width: '100%' }} />
              )}
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="dueDate" label="截止日期">
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="description" label="详细描述">
          <Input.TextArea rows={3} placeholder="补充验收标准、复现步骤或技术要点" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
