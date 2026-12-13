'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import { PmsProject } from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  projects: PmsProject[];
  defaultProjectId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const IterationModal: React.FC<Props> = ({
  open,
  projects,
  defaultProjectId,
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
      projectId: defaultProjectId ?? projects[0]?.id,
      startDate: dayjs(),
      endDate: dayjs().add(14, 'day'),
    });
  }, [open, defaultProjectId, projects, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        projectId: Number(v.projectId),
        name: v.name.trim(),
        goal: v.goal?.trim() ? v.goal.trim() : null,
        startDate: v.startDate ? v.startDate.format('YYYY-MM-DD') : null,
        endDate: v.endDate ? v.endDate.format('YYYY-MM-DD') : null,
      };
      setSaving(true);
      await axiosInstance.post('/pms/iteration', payload);
      message.success('迭代计划已创建');
      onSuccess();
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建迭代失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="新建项目迭代"
      open={open}
      forceRender
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={560}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="projectId"
          label="所属项目"
          rules={[{ required: true, message: '请选择所属项目' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择项目"
            options={projects.map((p) => ({
              value: p.id,
              label: `${p.name} (${p.code})`,
            }))}
          />
        </Form.Item>
        <Form.Item
          name="name"
          label="迭代名称"
          rules={[
            { required: true, message: '请输入迭代名称' },
            { max: 100, message: '名称不超过 100 个字符' },
          ]}
        >
          <Input placeholder="例如 Sprint 12 - 核心流程重构" />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="startDate" label="开始日期">
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="endDate" label="结束日期">
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="goal"
          label="迭代目标"
          rules={[{ max: 500, message: '目标说明不超过 500 个字符' }]}
        >
          <Input.TextArea rows={3} placeholder="描述本迭代的关键交付里程碑与验收标准" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
