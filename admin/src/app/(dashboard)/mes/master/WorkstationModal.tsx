'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, Form, Input, Modal, Row, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, MesWorkshop, MesWorkstation } from './types';

interface Props {
  open: boolean;
  editing: MesWorkstation | null;
  workshops: MesWorkshop[];
  onClose: () => void;
  onSuccess: () => void;
}

export const WorkstationModal: React.FC<Props> = ({
  open,
  editing,
  workshops,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      editing
        ? {
            code: editing.code,
            name: editing.name,
            workshopId: editing.workshopId,
            process: editing.process ?? '',
            status: editing.status,
            remark: editing.remark ?? '',
          }
        : {
            status: 'ENABLE',
            process: '',
            remark: '',
          },
    );
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        code: values.code.trim(),
        name: values.name.trim(),
        workshopId: Number(values.workshopId),
        process: values.process?.trim() ? values.process.trim() : null,
        status: values.status || 'ENABLE',
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/mes/workstation/${editing.id}`, payload);
      } else {
        await axiosInstance.post('/mes/workstation', payload);
      }
      message.success(editing ? '工作站信息已更新' : '工作站已创建');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存工作站失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? '编辑工作站' : '新增工作站'}
      open={open}
      width={560}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="code"
              label="工作站编码"
              rules={[
                { required: true, message: '请输入工作站编码' },
                { max: 64, message: '最多 64 个字符' },
              ]}
            >
              <Input placeholder="例如：ST-SMT-01" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="name"
              label="工作站名称"
              rules={[
                { required: true, message: '请输入工作站名称' },
                { max: 100, message: '最多 100 个字符' },
              ]}
            >
              <Input placeholder="例如：一号贴片工位" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="workshopId"
              label="所属车间"
              rules={[{ required: true, message: '请选择所属车间' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择车间"
                options={workshops.map((w) => ({ value: w.id, label: `${w.name} (${w.code})` }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="process"
              label="绑定工序"
              rules={[{ max: 100, message: '最多 100 个字符' }]}
            >
              <Input placeholder="例如：SMT 贴片 / 老化测试" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="status" label="状态" rules={[{ required: true, message: '请选择状态' }]}>
          <Select options={COMMON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
        </Form.Item>
        <Form.Item name="remark" label="备注说明" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} showCount placeholder="可选填写工站工艺参数或说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
