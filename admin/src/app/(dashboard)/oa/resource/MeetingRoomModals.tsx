'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { COMMON_STATUS_OPTIONS, OaMeetingRoom, SimpleUser } from './types';

const { RangePicker } = DatePicker;

interface CreateRoomProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateMeetingRoomModal: React.FC<CreateRoomProps> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ name: '', location: '', capacity: 10, equipment: '', status: 'ENABLE' });
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await axiosInstance.post('/oa/meeting-room', {
        name: values.name.trim(),
        location: values.location?.trim() ? values.location.trim() : null,
        capacity: Number(values.capacity ?? 10),
        equipment: values.equipment?.trim() ? values.equipment.trim() : null,
        status: values.status || 'ENABLE',
      });
      message.success('会议室创建成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建会议室失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal forceRender title="新增会议室" open={open} width={540} confirmLoading={saving} onCancel={onClose} onOk={handleOk}>
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={14}>
            <Form.Item name="name" label="会议室名称" rules={[{ required: true, message: '请输入名称' }, { max: 100 }]}>
              <Input placeholder="例如：3楼海棠会议室" maxLength={100} />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item name="capacity" label="容纳人数" rules={[{ required: true, message: '请输入人数' }]}>
              <InputNumber min={1} max={500} style={{ width: '100%' }} addonAfter="人" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={14}>
            <Form.Item name="location" label="所在位置" rules={[{ max: 128 }]}>
              <Input placeholder="例如：A座3楼西侧" maxLength={128} />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item name="status" label="可用状态" rules={[{ required: true }]}>
              <Select options={COMMON_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="equipment" label="配套设备" rules={[{ max: 255 }]}>
          <Input placeholder="例如：投影仪、白板、视频会议终端" maxLength={255} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

interface BookRoomProps {
  open: boolean;
  rooms: OaMeetingRoom[];
  users: SimpleUser[];
  defaultRoomId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const BookMeetingRoomModal: React.FC<BookRoomProps> = ({
  open,
  rooms,
  users,
  defaultRoomId,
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
      roomId: defaultRoomId,
      subject: '',
      timeRange: [start, start.add(1, 'hour')],
      attendees: [],
    });
  }, [open, defaultRoomId, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const [startTime, endTime] = values.timeRange || [];
      if (!startTime || !endTime || !endTime.isAfter(startTime)) {
        message.error('会议结束时间必须晚于开始时间');
        return;
      }
      setSaving(true);
      await axiosInstance.post('/oa/meeting-room/booking', {
        roomId: Number(values.roomId),
        subject: values.subject.trim(),
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        attendees: Array.isArray(values.attendees) ? values.attendees.map(Number) : [],
      });
      message.success('会议室预定成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '预定会议室失败');
    } finally {
      setSaving(false);
    }
  };

  const enabledRooms = rooms.filter((r) => r.status === 'ENABLE');

  return (
    <Modal forceRender title="预定会议室" open={open} width={580} confirmLoading={saving} onCancel={onClose} onOk={handleOk}>
      <Form form={form} layout="vertical">
        <Form.Item name="roomId" label="选择会议室" rules={[{ required: true, message: '请选择会议室' }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择启用中的会议室"
            options={enabledRooms.map((r) => ({ value: r.id, label: `${r.name}（${r.capacity}人${r.location ? ` · ${r.location}` : ''}）` }))}
          />
        </Form.Item>
        <Form.Item name="subject" label="会议主题" rules={[{ required: true, message: '请输入会议主题' }, { max: 200 }]}>
          <Input placeholder="例如：Q4 研发进度评审会" maxLength={200} />
        </Form.Item>
        <Form.Item name="timeRange" label="会议起止时间（系统自动检测冲突）" rules={[{ required: true, message: '请选择时间段' }]}>
          <RangePicker style={{ width: '100%' }} showTime={{ format: 'HH:mm' }} format="YYYY-MM-DD HH:mm" />
        </Form.Item>
        <Form.Item name="attendees" label="参会人员">
          <Select
            mode="multiple"
            allowClear
            optionFilterProp="label"
            placeholder={users.length > 0 ? '可选选择参会人员' : '暂无可选用户列表，可直接留空'}
            options={users.map((u) => ({ value: u.id, label: u.nickname ? `${u.nickname} (${u.username})` : u.username }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
