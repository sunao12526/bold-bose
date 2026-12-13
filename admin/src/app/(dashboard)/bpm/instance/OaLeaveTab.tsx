'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EyeOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BPM_STATUS_MAP, BpmOaLeaveRecord, LEAVE_TYPE_MAP, LEAVE_TYPE_OPTIONS } from './types';

interface Props {
  active: boolean;
  onViewInstance: (instanceId: number) => void;
  onCreated?: () => void;
}

export const OaLeaveTab: React.FC<Props> = ({ active, onViewInstance, onCreated }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BpmOaLeaveRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [detail, setDetail] = useState<BpmOaLeaveRecord | null>(null);

  const fetchList = useCallback(async (p = page, ps = pageSize) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<{ items: BpmOaLeaveRecord[]; total: number }>(
        '/bpm/oa/leave/my-page',
        { params: { page: p, pageSize: ps } },
      );
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载请假记录失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    if (active) fetchList(page, pageSize);
  }, [active, fetchList, page, pageSize]);

  const openCreate = () => {
    form.resetFields();
    form.setFieldsValue({ type: 2, day: 1 });
    setCreateOpen(true);
  };

  const openDetail = async (id: number) => {
    try {
      const res = await axiosInstance.get<BpmOaLeaveRecord>(`/bpm/oa/leave/${id}`);
      setDetail(res.data);
    } catch (err: any) {
      message.error(err?.message || '获取请假详情失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const [start, end] = values.timeRange || [];
      if (!start || !end) {
        message.warning('请选择请假起止时间');
        return;
      }
      setSubmitting(true);
      await axiosInstance.post('/bpm/oa/leave/create', {
        type: Number(values.type),
        reason: values.reason.trim(),
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        day: Number(values.day),
      });
      message.success('提交请假申请成功（若已部署 oa_leave 模型将自动触发审批流）');
      setCreateOpen(false);
      fetchList(page, pageSize);
      onCreated?.();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交请假申请失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnsType<BpmOaLeaveRecord> = [
    { title: '编号', dataIndex: 'id', width: 80 },
    { title: '请假类型', dataIndex: 'type', width: 100, render: (t: number) => <Tag color="geekblue">{LEAVE_TYPE_MAP[t] || `类型(${t})`}</Tag> },
    { title: '天数', dataIndex: 'day', width: 80, render: (d: number) => `${d} 天` },
    { title: '开始时间', dataIndex: 'startTime', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-') },
    { title: '结束时间', dataIndex: 'endTime', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-') },
    { title: '请假事由', dataIndex: 'reason', ellipsis: true },
    {
      title: '审批状态', dataIndex: 'status', width: 100,
      render: (s: number) => {
        const meta = BPM_STATUS_MAP[s] || { text: String(s), color: 'default' };
        return <Tag color={meta.color}>{meta.text}</Tag>;
      },
    },
    {
      title: '操作', key: 'actions', width: 170, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openDetail(record.id)}>详情</Button>
          {record.processInstanceId && (
            <Button type="link" size="small" onClick={() => onViewInstance(record.processInstanceId!)}>审批流</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 16 }}>
        <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize)}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>发起请假申请</Button>
      </div>
      <Table<BpmOaLeaveRecord>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1050 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <Modal forceRender title="发起 OA 请假申请" open={createOpen} onCancel={() => setCreateOpen(false)} onOk={handleSubmit} confirmLoading={submitting} width={540}>
        <Form form={form} layout="vertical">
          <Space style={{ width: '100%' }} size={16}>
            <Form.Item name="type" label="请假类型" style={{ width: 230 }} rules={[{ required: true }]}><Select options={LEAVE_TYPE_OPTIONS} /></Form.Item>
            <Form.Item name="day" label="请假天数" style={{ width: 230 }} rules={[{ required: true, message: '请输入天数' }]}><InputNumber min={0.5} step={0.5} style={{ width: '100%' }} /></Form.Item>
          </Space>
          <Form.Item name="timeRange" label="请假起止时间" rules={[{ required: true, message: '请选择请假起止时间' }]}>
            <DatePicker.RangePicker
              showTime
              style={{ width: '100%' }}
              onChange={(vals) => {
                if (vals?.[0] && vals?.[1]) {
                  const diffDays = Math.max(0.5, Number((vals[1].diff(vals[0], 'hour') / 24).toFixed(1)));
                  form.setFieldsValue({ day: diffDays });
                }
              }}
            />
          </Form.Item>
          <Form.Item name="reason" label="请假事由" rules={[{ required: true, message: '请填写请假原因' }, { max: 1000 }]}>
            <Input.TextArea rows={3} placeholder="请说明请假具体原因及工作交接情况" />
          </Form.Item>
        </Form>
      </Modal>
      <Modal title="请假申请详情" open={Boolean(detail)} onCancel={() => setDetail(null)} footer={null} width={540}>
        {detail && (
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="申请编号">{detail.id}</Descriptions.Item>
            <Descriptions.Item label="请假类型">{LEAVE_TYPE_MAP[detail.type] || detail.type}</Descriptions.Item>
            <Descriptions.Item label="请假天数">{detail.day} 天</Descriptions.Item>
            <Descriptions.Item label="关联流程">{detail.processInstanceId ? `#${detail.processInstanceId}` : '未关联'}</Descriptions.Item>
            <Descriptions.Item label="开始时间">{dayjs(detail.startTime).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
            <Descriptions.Item label="结束时间">{dayjs(detail.endTime).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
            <Descriptions.Item label="请假事由" span={2}>{detail.reason}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};
