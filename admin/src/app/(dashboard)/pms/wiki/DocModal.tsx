'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { PmsKnowledgeDoc, PmsKnowledgeLibrary } from './types';

interface Props {
  open: boolean;
  editing: PmsKnowledgeDoc | null;
  libraries: PmsKnowledgeLibrary[];
  siblingDocs: PmsKnowledgeDoc[];
  defaultLibraryId?: number;
  defaultParentId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const DocModal: React.FC<Props> = ({
  open,
  editing,
  libraries,
  siblingDocs,
  defaultLibraryId,
  defaultParentId,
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
        libraryId: editing.libraryId,
        parentId: editing.parentId ?? 0,
        title: editing.title,
        content: editing.content,
      });
    } else {
      form.setFieldsValue({
        libraryId: defaultLibraryId ?? libraries[0]?.id,
        parentId: defaultParentId ?? 0,
        title: '',
        content: '',
      });
    }
  }, [open, editing, defaultLibraryId, defaultParentId, libraries, form]);

  const watchedLibraryId = Form.useWatch('libraryId', form);
  const parentCandidates = siblingDocs.filter(
    (d) =>
      (!watchedLibraryId || d.libraryId === watchedLibraryId) &&
      (!editing || d.id !== editing.id),
  );

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      setSaving(true);
      if (editing) {
        // 显式提交 parentId、title、content，避免后端 UpdatePmsKnowledgeDocSchema (.partial().default(0)) 覆写 parentId
        await axiosInstance.put(`/pms/knowledge/doc/${editing.id}`, {
          parentId: Number(v.parentId ?? editing.parentId ?? 0),
          title: v.title.trim(),
          content: v.content,
        });
        message.success('知识文档已保存');
      } else {
        await axiosInstance.post('/pms/knowledge/doc', {
          libraryId: Number(v.libraryId),
          parentId: Number(v.parentId ?? 0),
          title: v.title.trim(),
          content: v.content,
        });
        message.success('知识文档创建成功');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存文档失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? '编辑知识文档' : '新建知识文档'}
      open={open}
      forceRender
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={720}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="libraryId"
              label="所属知识库空间"
              rules={[{ required: true, message: '请选择知识库空间' }]}
            >
              <Select
                disabled={Boolean(editing)}
                placeholder="请选择空间"
                options={libraries.map((lib) => ({ value: lib.id, label: lib.name }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="parentId" label="父级文档（目录层级）">
              <Select
                showSearch
                optionFilterProp="label"
                options={[
                  { value: 0, label: '顶级文档（根目录）' },
                  ...parentCandidates.map((d) => ({ value: d.id, label: d.title })),
                ]}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="title"
          label="文档标题"
          rules={[
            { required: true, message: '请输入文档标题' },
            { max: 200, message: '标题不超过 200 个字符' },
          ]}
        >
          <Input placeholder="请输入清晰的文档标题" />
        </Form.Item>
        <Form.Item
          name="content"
          label="文档正文内容"
          rules={[{ required: true, message: '请输入文档正文内容' }]}
        >
          <Input.TextArea rows={10} placeholder="支持纯文本或 Markdown 格式编写团队知识文档..." />
        </Form.Item>
      </Form>
    </Modal>
  );
};
