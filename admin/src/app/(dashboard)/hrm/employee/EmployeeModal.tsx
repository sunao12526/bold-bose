'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import {
  HrmEmployee,
  SimpleDept,
  SimpleInsuranceScheme,
  WORK_STATUS_OPTIONS,
  centsToYuan,
  yuanToCents,
} from './types';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  editing: HrmEmployee | null;
  depts: SimpleDept[];
  schemes: SimpleInsuranceScheme[];
  onClose: () => void;
  onSuccess: () => void;
}

export const EmployeeModal: React.FC<Props> = ({
  open,
  editing,
  depts,
  schemes,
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
        jobNumber: editing.jobNumber,
        name: editing.name,
        mobile: editing.mobile,
        email: editing.email || undefined,
        deptId: editing.deptId ?? undefined,
        post: editing.post || undefined,
        workStatus: editing.workStatus,
        entryDate: editing.entryDate ? dayjs(editing.entryDate) : dayjs(),
        baseSalaryYuan: centsToYuan(editing.baseSalary),
        schemeId: editing.schemeId ?? undefined,
        userId: editing.userId ?? undefined,
      });
    } else {
      form.setFieldsValue({
        workStatus: 2,
        entryDate: dayjs(),
        baseSalaryYuan: 0,
      });
    }
  }, [open, editing, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      // 完整提交全部字段，防止后端 UpdateHrmEmployeeSchema (.partial().default()) 覆写 workStatus / baseSalary
      const payload = {
        jobNumber: v.jobNumber.trim(),
        name: v.name.trim(),
        mobile: v.mobile.trim(),
        email: v.email?.trim() ? v.email.trim() : null,
        deptId: v.deptId !== undefined && v.deptId !== null ? Number(v.deptId) : null,
        post: v.post?.trim() ? v.post.trim() : null,
        workStatus: Number(v.workStatus ?? editing?.workStatus ?? 2),
        entryDate: v.entryDate.format('YYYY-MM-DD'),
        baseSalary: yuanToCents(v.baseSalaryYuan ?? 0),
        schemeId: v.schemeId !== undefined && v.schemeId !== null ? Number(v.schemeId) : null,
        userId: v.userId !== undefined && v.userId !== null ? Number(v.userId) : null,
      };
      setSaving(true);
      if (editing) {
        await axiosInstance.put(`/hrm/employee/${editing.id}`, payload);
        message.success('员工档案已更新');
      } else {
        await axiosInstance.post('/hrm/employee', payload);
        message.success('员工入职建档成功');
      }
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || (editing ? '更新员工档案失败' : '办理员工入职失败'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title={editing ? `编辑员工档案 - ${editing.name}` : '办理员工入职建档'}
      open={open}
      width={680}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="jobNumber" label="工号" rules={[{ required: true, message: '请输入工号' }, { max: 64 }]}>
              <Input placeholder="如 EMP-2026001" disabled={!!editing} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="name" label="员工姓名" rules={[{ required: true, message: '请输入姓名' }, { max: 64 }]}>
              <Input placeholder="请输入姓名" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="mobile" label="手机号码" rules={[{ required: true, message: '请输入手机号' }, { max: 32 }]}>
              <Input placeholder="请输入手机号" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="email" label="电子邮箱" rules={[{ max: 128 }]}>
              <Input placeholder="选填，如 name@company.com" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="deptId" label="所属部门">
              {depts.length > 0 ? (
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="请选择部门"
                  options={depts.map((d) => ({ value: d.id, label: d.name }))}
                />
              ) : (
                <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="部门ID（选填）" />
              )}
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="post" label="岗位名称" rules={[{ max: 64 }]}>
              <Input placeholder="如 高级前端工程师" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="workStatus" label="在职状态" rules={[{ required: true, message: '请选择在职状态' }]}>
              <Select options={WORK_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="entryDate" label="入职日期" rules={[{ required: true, message: '请选择入职日期' }]}>
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="baseSalaryYuan"
              label="基本工资（元/月）"
              rules={[{ required: true, message: '请输入基本工资' }, { type: 'number', min: 0, message: '不能小于 0' }]}
            >
              <InputNumber min={0} precision={2} step={500} style={{ width: '100%' }} addonBefore="¥" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="schemeId" label="关联社保方案">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="请选择社保缴纳方案"
                options={schemes.map((s) => ({
                  value: s.id,
                  label: s.city ? `${s.name} (${s.city})` : s.name,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="userId" label="关联系统用户ID（选填）">
              <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="关联账号 ID" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
