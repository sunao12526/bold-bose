'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import { PmsProject, PROJECT_STATUS_OPTIONS } from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  editing: PmsProject | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ProjectModal: React.FC<Props> = ({ open, editing, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        code: editing.code,
        name: editing.name,
        description: editing.description || '',
        status: editing.status,
        startDate: editing.startDate ? dayjs(editing.startDate.slice(0, 10), 'YYYY-MM-DD') : null,
        endDate: editing.endDate ? dayjs(editing.endDate.slice(0, 10), 'YYYY-MM-DD') : null,
      });
    } else {
      form.setFieldsValue({
        status: 10,
        startDate: dayjs(),
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const basePayload = {
        code: v.code.trim(),
        name: v.name.trim(),
        description: v.description?.trim() ? v.description.trim() : null,
        startDate: v.startDate ? v.startDate.format('YYYY-MM-DD') : null,
        endDate: v.endDate ? v.endDate.format('YYYY-MM-DD') : null,
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/pms/project/${editing.id}`, {
          ...basePayload,
          status: Number(v.status ?? editing.status),
        });
        message.success('项目信息已更新');
      } else {
        await axiosInstance.post('/pms/project', basePayload);
        message.success('项目创建成功，已自动将您设为负责人');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存项目失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? '编辑项目' : '新建项目'}
      open={open}
      forceRender
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={600}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="code"
              label="项目编码"
              rules={[
                { required: true, message: '请输入项目编码' },
                { max: 64, message: '长度不超过 64 个字符' },
              ]}
            >
              <Input placeholder="例如 PROJ-2026-01" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="name"
              label="项目名称"
              rules={[
                { required: true, message: '请输入项目名称' },
                { max: 128, message: '长度不超过 128 个字符' },
              ]}
            >
              <Input placeholder="请输入项目名称" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="startDate" label="计划开始日期">
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="endDate" label="计划结束日期">
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
        </Row>
        {editing && (
          <Form.Item name="status" label="项目状态" rules={[{ required: true, message: '请选择状态' }]}>
            <Select options={PROJECT_STATUS_OPTIONS} />
          </Form.Item>
        )}
        <Form.Item
          name="description"
          label="项目描述"
          rules={[{ max: 500, message: '描述不超过 500 个字符' }]}
        >
          <Input.TextArea rows={3} placeholder="请输入项目目标、背景或交付范围" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
