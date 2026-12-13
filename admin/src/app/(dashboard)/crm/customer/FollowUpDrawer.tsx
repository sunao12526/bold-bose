'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, DatePicker, Drawer, Empty, Form, Input, List, Pagination, Select, Space, Tag, message } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { FOLLOW_TYPE_OPTIONS, fmtTime } from './shared';

interface Props {
  open: boolean;
  bizType: number;
  bizId: number | null;
  title: string;
  onClose: () => void;
  /** 新增跟进后回调（后端会同步更新最近/下次联系时间） */
  onChanged?: () => void;
}

/** 跟进记录抽屉：GET /crm/follow-up-record/page、POST /crm/follow-up-record */
export const FollowUpDrawer: React.FC<Props> = ({ open, bizType, bizId, title, onClose, onChanged }) => {
  const [form] = Form.useForm();
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const pageSize = 10;

  const fetchList = useCallback(async () => {
    if (!bizId) return;
    setLoading(true);
    try {
      const res = await axiosInstance.get('/crm/follow-up-record/page', {
        params: { bizType, bizId, page, pageSize },
      });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载跟进记录失败');
    } finally {
      setLoading(false);
    }
  }, [bizType, bizId, page]);

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ type: 1 });
    }
  }, [open, bizId, form]);

  useEffect(() => {
    if (open) fetchList();
  }, [open, fetchList]);

  useEffect(() => {
    if (open) setPage(1);
  }, [open, bizId]);

  const handleSubmit = async (values: any) => {
    if (!bizId) return;
    setSubmitting(true);
    try {
      await axiosInstance.post('/crm/follow-up-record', {
        bizType,
        bizId,
        type: values.type,
        content: values.content,
        ...(values.nextTime ? { nextTime: values.nextTime.toISOString() } : {}),
      });
      message.success('跟进记录已添加');
      form.resetFields();
      form.setFieldsValue({ type: 1 });
      if (page === 1) fetchList();
      else setPage(1);
      onChanged?.();
    } catch (err: any) {
      message.error(err?.message || '添加跟进记录失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer title={`跟进记录 - ${title}`} open={open} onClose={onClose} width={520} forceRender>
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Space style={{ width: '100%' }} align="start">
          <Form.Item name="type" label="跟进方式" style={{ width: 140 }}>
            <Select options={FOLLOW_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item name="nextTime" label="下次联系时间" style={{ width: 240 }}>
            <DatePicker showTime style={{ width: '100%' }} placeholder="可选" />
          </Form.Item>
        </Space>
        <Form.Item name="content" label="跟进内容" rules={[{ required: true, message: '请输入跟进内容' }]}>
          <Input.TextArea rows={3} placeholder="请输入本次跟进的沟通内容" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={submitting}>
          添加跟进
        </Button>
      </Form>
      <List
        style={{ marginTop: 24 }}
        loading={loading}
        locale={{ emptyText: <Empty description="暂无跟进记录" /> }}
        dataSource={items}
        renderItem={(r: any) => (
          <List.Item key={r.id}>
            <List.Item.Meta
              title={
                <Space>
                  <Tag color="blue">{FOLLOW_TYPE_OPTIONS.find((o) => o.value === r.type)?.label || '其他'}</Tag>
                  <span style={{ color: '#8c8c8c', fontSize: 12 }}>{fmtTime(r.createdAt)}</span>
                  <span style={{ color: '#8c8c8c', fontSize: 12 }}>用户 #{r.creatorUserId}</span>
                </Space>
              }
              description={
                <div>
                  <div style={{ color: '#262626', whiteSpace: 'pre-wrap' }}>{r.content}</div>
                  {r.nextTime && (
                    <div style={{ color: '#fa8c16', marginTop: 4 }}>下次联系：{fmtTime(r.nextTime)}</div>
                  )}
                </div>
              }
            />
          </List.Item>
        )}
      />
      {total > pageSize && (
        <Pagination
          size="small"
          current={page}
          pageSize={pageSize}
          total={total}
          onChange={setPage}
          style={{ textAlign: 'right', marginTop: 8 }}
        />
      )}
    </Drawer>
  );
};
