'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select, Switch } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  ANNOUNCEMENT_STATUS_OPTIONS,
  ANNOUNCEMENT_TYPE_OPTIONS,
  OaAnnouncement,
} from './types';

interface Props {
  open: boolean;
  editing: OaAnnouncement | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AnnouncementModal: React.FC<Props> = ({
  open,
  editing,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        title: editing.title,
        type: editing.type,
        content: editing.content,
        top: Boolean(editing.top),
        status: editing.status,
      });
    } else {
      form.setFieldsValue({
        title: '',
        type: 1,
        content: '',
        top: false,
        status: 1,
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      // 完整提交 5 个字段，防止后端 UpdateOaAnnouncementSchema (.partial() + .default()) 覆写缺省值
      const payload = {
        title: values.title.trim(),
        type: Number(values.type ?? 1),
        content: values.content.trim(),
        top: Boolean(values.top),
        status: Number(values.status ?? 1),
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/oa/announcement/${editing.id}`, payload);
        message.success('公告更新成功');
      } else {
        await axiosInstance.post('/oa/announcement', payload);
        message.success(payload.status === 1 ? '公告发布成功' : '已保存为公告草稿');
      }
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || (editing ? '更新公告失败' : '发布公告失败'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑企业公告' : '发布企业公告'}
      open={open}
      width={660}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="title"
          label="公告标题"
          rules={[
            { required: true, message: '请输入公告标题' },
            { max: 200, message: '最多 200 个字符' },
          ]}
        >
          <Input placeholder="请输入清晰的公告标题" maxLength={200} showCount />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="type"
              label="公告类型"
              rules={[{ required: true, message: '请选择公告类型' }]}
            >
              <Select
                options={ANNOUNCEMENT_TYPE_OPTIONS.map(({ value, label }) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="status"
              label="发布状态"
              rules={[{ required: true, message: '请选择发布状态' }]}
            >
              <Select
                options={ANNOUNCEMENT_STATUS_OPTIONS.map(({ value, label }) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="top" label="置顶展示" valuePropName="checked">
              <Switch checkedChildren="置顶" unCheckedChildren="常规" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="content"
          label="公告正文"
          rules={[{ required: true, message: '请输入公告正文内容' }]}
        >
          <Input.TextArea
            rows={7}
            placeholder="请输入通知公告正文详情..."
            showCount
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
