'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import { CONTRACT_TYPE_OPTIONS, HrmEmployee } from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  employees: HrmEmployee[];
  defaultEmployeeId?: number;
  defaultStartDate?: string;
  title?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const ContractModal: React.FC<Props> = ({
  open,
  employees,
  defaultEmployeeId,
  defaultStartDate,
  title,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const contractType = Form.useWatch('type', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const start = defaultStartDate ? dayjs(defaultStartDate, 'YYYY-MM-DD') : dayjs();
    const safeStart = start.isValid() ? start : dayjs();
    form.setFieldsValue({
      employeeId: defaultEmployeeId,
      contractNo: `HT-${dayjs().format('YYYYMMDD')}-${String(Math.floor(100 + Math.random() * 900))}`,
      type: 1,
      startDate: safeStart,
      endDate: safeStart.add(3, 'year'),
      remark: '',
    });
  }, [open, defaultEmployeeId, defaultStartDate, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (values.endDate && values.endDate.isBefore(values.startDate, 'day')) {
        message.error('合同结束日期不能早于开始日期');
        return;
      }
      const payload = {
        employeeId: Number(values.employeeId),
        contractNo: values.contractNo.trim(),
        type: Number(values.type ?? 1),
        startDate: values.startDate.format('YYYY-MM-DD'),
        endDate: values.type === 2 ? null : values.endDate ? values.endDate.format('YYYY-MM-DD') : null,
        remark: values.remark?.trim() ? values.remark.trim() : null,
      };
      setSaving(true);
      await axiosInstance.post('/hrm/contract', payload);
      message.success('劳动合同签署成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '签署劳动合同失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={title || '签署劳动合同'}
      open={open}
      width={600}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="employeeId"
              label="签署员工"
              rules={[{ required: true, message: '请选择员工' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="请选择员工"
                options={employees.map((e) => ({
                  value: e.id,
                  label: `${e.name} (${e.jobNumber})`,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="contractNo"
              label="合同编号"
              rules={[{ required: true, message: '请输入合同编号' }, { max: 64 }]}
            >
              <Input placeholder="唯一合同编号" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="type"
              label="合同类型"
              rules={[{ required: true, message: '请选择合同类型' }]}
            >
              <Select options={CONTRACT_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="startDate"
              label="生效日期"
              rules={[{ required: true, message: '请选择生效日期' }]}
            >
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="endDate" label="到期日期">
              <DatePicker
                style={{ width: '100%' }}
                format="YYYY-MM-DD"
                disabled={contractType === 2}
                placeholder={contractType === 2 ? '无固定期限' : '选填'}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="remark" label="合同备注" rules={[{ max: 500, message: '最多 500 个字符' }]}>
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="可选填写试用期条款、续签说明等" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
