'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Col, Form, Input, InputNumber, Modal, Radio, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  BALANCE_DIR_OPTIONS,
  fenToYuanNumber,
  FmsSubject,
  SUBJECT_CATEGORY_OPTIONS,
  yuanToFen,
} from './types';

interface Props {
  open: boolean;
  accountSetId?: number;
  editing: FmsSubject | null;
  defaultParent?: FmsSubject | null;
  subjects: FmsSubject[];
  onClose: () => void;
  onSuccess: () => void;
}

export const SubjectModal: React.FC<Props> = ({
  open,
  accountSetId,
  editing,
  defaultParent,
  subjects,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const parentOptions = useMemo(() => {
    return [
      { value: 0, label: '无（一级顶级科目）' },
      ...subjects
        .filter((s) => !editing || s.id !== editing.id)
        .map((s) => ({ value: s.id, label: `${s.code} ${s.name}` })),
    ];
  }, [subjects, editing]);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        parentId: editing.parentId ?? 0,
        code: editing.code,
        name: editing.name,
        category: editing.category,
        balanceDir: editing.balanceDir,
        initialBalanceYuan: fenToYuanNumber(editing.initialBalance),
      });
    } else if (defaultParent) {
      form.setFieldsValue({
        parentId: defaultParent.id,
        code: `${defaultParent.code}01`,
        name: '',
        category: defaultParent.category,
        balanceDir: defaultParent.balanceDir,
        initialBalanceYuan: 0,
      });
    } else {
      form.setFieldsValue({
        parentId: 0,
        code: '',
        name: '',
        category: 1,
        balanceDir: 1,
        initialBalanceYuan: 0,
      });
    }
  }, [open, editing, defaultParent, form]);

  const handleCategoryChange = (category: number) => {
    if (editing) return;
    const defaultDir = category === 1 || category === 4 ? 1 : -1;
    form.setFieldValue('balanceDir', defaultDir);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (!editing && !accountSetId) {
        message.warning('请先选择财务账套');
        return;
      }
      // 完整提交全部 6 个字段，避免 Zod .partial().default() 覆写未传字段
      const basePayload = {
        code: values.code.trim(),
        name: values.name.trim(),
        category: Number(values.category),
        balanceDir: Number(values.balanceDir),
        initialBalance: yuanToFen(values.initialBalanceYuan),
        parentId: Number(values.parentId || 0),
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/fms/subject/${editing.id}`, basePayload);
        message.success('会计科目已更新');
      } else {
        await axiosInstance.post('/fms/subject', {
          accountSetId,
          ...basePayload,
        });
        message.success('会计科目已创建');
      }
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存会计科目失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑会计科目' : '新增会计科目'}
      open={open}
      width={580}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item name="parentId" label="上级科目">
          <Select showSearch optionFilterProp="label" options={parentOptions} />
        </Form.Item>
        <Row gutter={16}>
          <Col span={10}>
            <Form.Item
              name="code"
              label="科目编码"
              rules={[
                { required: true, message: '请输入科目编码' },
                { max: 32, message: '最多 32 个字符' },
              ]}
            >
              <Input placeholder="例如：1002" />
            </Form.Item>
          </Col>
          <Col span={14}>
            <Form.Item
              name="name"
              label="科目名称"
              rules={[
                { required: true, message: '请输入科目名称' },
                { max: 100, message: '最多 100 个字符' },
              ]}
            >
              <Input placeholder="例如：银行存款" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="category"
              label="科目分类"
              rules={[{ required: true, message: '请选择科目分类' }]}
            >
              <Select
                onChange={handleCategoryChange}
                options={SUBJECT_CATEGORY_OPTIONS.map(({ value, label }) => ({ value, label }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="balanceDir"
              label="余额方向"
              rules={[{ required: true, message: '请选择余额方向' }]}
            >
              <Radio.Group optionType="button" buttonStyle="solid">
                {BALANCE_DIR_OPTIONS.map((opt) => (
                  <Radio.Button key={opt.value} value={opt.value}>
                    {opt.label}
                  </Radio.Button>
                ))}
              </Radio.Group>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="initialBalanceYuan"
              label="期初余额（元）"
              rules={[{ required: true, message: '请输入期初余额' }]}
            >
              <InputNumber precision={2} style={{ width: '100%' }} placeholder="0.00" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
