'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { OaVehicle } from './types';

const { RangePicker } = DatePicker;

interface CreateVehicleProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateVehicleModal: React.FC<CreateVehicleProps> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ plateNumber: '', brand: '', seats: 5, mileage: 0 });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await axiosInstance.post('/oa/vehicle', {
        plateNumber: values.plateNumber.trim(),
        brand: values.brand.trim(),
        seats: Number(values.seats ?? 5),
        mileage: Number(values.mileage ?? 0),
      });
      message.success('公车档案登记成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '登记公车档案失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal forceRender title="登记公车档案" open={open} width={520} confirmLoading={saving} onCancel={onClose} onOk={handleOk}>
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="plateNumber" label="车牌号" rules={[{ required: true, message: '请输入车牌号' }, { max: 32 }]}>
              <Input placeholder="例如：京A·88888" maxLength={32} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="brand" label="品牌型号" rules={[{ required: true, message: '请输入品牌型号' }, { max: 64 }]}>
              <Input placeholder="例如：别克 GL8 商务车" maxLength={64} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="seats" label="荷载座位数" rules={[{ required: true, message: '请输入座位数' }]}>
              <InputNumber min={1} max={60} style={{ width: '100%' }} addonAfter="座" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="mileage" label="当前里程" rules={[{ required: true, message: '请输入里程数' }]}>
              <InputNumber min={0} style={{ width: '100%' }} addonAfter="km" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};

interface ApplyVehicleProps {
  open: boolean;
  vehicles: OaVehicle[];
  defaultVehicleId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const ApplyVehicleModal: React.FC<ApplyVehicleProps> = ({
  open,
  vehicles,
  defaultVehicleId,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const start = dayjs().add(1, 'hour').minute(0).second(0).millisecond(0);
    form.setFieldsValue({
      vehicleId: defaultVehicleId,
      destination: '',
      timeRange: [start, start.add(4, 'hour')],
      reason: '',
    });
  }, [open, defaultVehicleId, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const [startTime, endTime] = values.timeRange || [];
      if (!startTime || !endTime || !endTime.isAfter(startTime)) {
        message.error('预计归还时间必须晚于用车开始时间');
        return;
      }
      setSaving(true);
      await axiosInstance.post('/oa/vehicle/apply', {
        vehicleId: Number(values.vehicleId),
        destination: values.destination.trim(),
        reason: values.reason.trim(),
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      });
      message.success('用车申请提交成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交用车申请失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal forceRender title="提交用车申请" open={open} width={560} confirmLoading={saving} onCancel={onClose} onOk={handleOk}>
      <Form form={form} layout="vertical">
        <Form.Item name="vehicleId" label="申请车辆" rules={[{ required: true, message: '请选择车辆' }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择公车"
            options={vehicles.map((v) => ({
              value: v.id,
              label: `${v.plateNumber} - ${v.brand}（${v.seats}座 · ${v.mileage}km）`,
            }))}
          />
        </Form.Item>
        <Form.Item name="destination" label="目的地" rules={[{ required: true, message: '请输入目的地' }, { max: 255 }]}>
          <Input placeholder="例如：高新区软件园客户拜访" maxLength={255} />
        </Form.Item>
        <Form.Item name="timeRange" label="用车时间范围" rules={[{ required: true, message: '请选择起止时间' }]}>
          <RangePicker style={{ width: '100%' }} showTime={{ format: 'HH:mm' }} format="YYYY-MM-DD HH:mm" />
        </Form.Item>
        <Form.Item name="reason" label="用车事由" rules={[{ required: true, message: '请填写用车事由' }, { max: 500 }]}>
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="说明出行目的及随行人员情况" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
