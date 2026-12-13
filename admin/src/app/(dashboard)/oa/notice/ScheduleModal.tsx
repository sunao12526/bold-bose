'use client';

import React, { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, Modal, Row, Switch } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

const { RangePicker } = DatePicker;

interface Props {
  open: boolean;
  defaultDate?: dayjs.Dayjs | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ScheduleModal: React.FC<Props> = ({
  open,
  defaultDate,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const allDay = Form.useWatch('allDay', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const base = defaultDate && defaultDate.isValid() ? defaultDate : dayjs();
    const start = base.hour(9).minute(0).second(0).millisecond(0);
    const end = base.hour(10).minute(0).second(0).millisecond(0);
    form.setFieldsValue({
      title: '',
      timeRange: [start, end],
      location: '',
      content: '',
      allDay: false,
    });
  }, [open, defaultDate, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const [rawStart, rawEnd] = values.timeRange || [];
      if (!rawStart || !rawEnd) {
        message.error('请选择日程起止时间');
        return;
      }
      const isAllDay = Boolean(values.allDay);
      const startTime = isAllDay ? rawStart.startOf('day') : rawStart;
      const endTime = isAllDay ? rawEnd.endOf('day') : rawEnd;
      if (!endTime.isAfter(startTime)) {
        message.error('日程结束时间必须晚于开始时间');
        return;
      }

      const payload = {
        title: values.title.trim(),
        content: values.content?.trim() ? values.content.trim() : null,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        location: values.location?.trim() ? values.location.trim() : null,
        allDay: isAllDay,
      };
      setSaving(true);
      await axiosInstance.post('/oa/schedule', payload);
      message.success('日程创建成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建日程失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="新建个人日程"
      open={open}
      width={580}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="title"
          label="日程主题"
          rules={[
            { required: true, message: '请输入日程主题' },
            { max: 128, message: '最多 128 个字符' },
          ]}
        >
          <Input placeholder="例如：产品周会、客户回访" maxLength={128} />
        </Form.Item>
        <Row gutter={16}>
          <Col span={17}>
            <Form.Item
              name="timeRange"
              label={allDay ? '日程日期范围' : '起止时间'}
              rules={[{ required: true, message: '请选择日程起止时间' }]}
            >
              <RangePicker
                style={{ width: '100%' }}
                showTime={allDay ? false : { format: 'HH:mm' }}
                format={allDay ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm'}
              />
            </Form.Item>
          </Col>
          <Col span={7}>
            <Form.Item name="allDay" label="全天日程" valuePropName="checked">
              <Switch checkedChildren="全天" unCheckedChildren="时段" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="location"
          label="日程地点"
          rules={[{ max: 128, message: '最多 128 个字符' }]}
        >
          <Input placeholder="可选填写会议室或出行地点" maxLength={128} />
        </Form.Item>
        <Form.Item
          name="content"
          label="日程内容"
          rules={[{ max: 500, message: '最多 500 个字符' }]}
        >
          <Input.TextArea
            rows={4}
            maxLength={500}
            showCount
            placeholder="可选填写议程、待办事项或备注"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
