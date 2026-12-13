'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Form, Input, Modal, Select, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EyeOutlined, ReloadOutlined, SearchOutlined, StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BPM_STATUS_MAP, BpmProcessInstanceRecord, INSTANCE_STATUS_OPTIONS } from './types';

interface Props {
  active: boolean;
  mode: 'my' | 'all';
  refreshSignal: number;
  onViewDetail: (id: number) => void;
}

export const InstanceListTab: React.FC<Props> = ({ active, mode, refreshSignal, onViewDetail }) => {
  const [searchForm] = Form.useForm();
  const [cancelForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BpmProcessInstanceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ name?: string; status?: number }>({});
  const [cancelTarget, setCancelTarget] = useState<BpmProcessInstanceRecord | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const endpoint = mode === 'my' ? '/bpm/process-instance/my-page' : '/bpm/process-instance/page';

  const fetchList = useCallback(async (p = page, ps = pageSize, f = filters) => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page: p, pageSize: ps };
      if (f.name?.trim()) params.name = f.name.trim();
      if (f.status !== undefined) params.status = f.status;
      const res = await axiosInstance.get<{ items: BpmProcessInstanceRecord[]; total: number }>(endpoint, { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载流程实例失败');
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, pageSize, filters]);

  useEffect(() => {
    if (active) fetchList(page, pageSize, filters);
  }, [active, refreshSignal, fetchList, page, pageSize, filters]);

  const openCancel = (record: BpmProcessInstanceRecord) => {
    setCancelTarget(record);
    cancelForm.resetFields();
    cancelForm.setFieldsValue({ reason: '' });
  };

  const handleCancelSubmit = async () => {
    if (!cancelTarget) return;
    try {
      const values = await cancelForm.validateFields();
      setCancelling(true);
      await axiosInstance.put(`/bpm/process-instance/${cancelTarget.id}/cancel`, {
        reason: values.reason?.trim() || '',
      });
      message.success('流程实例已撤回取消');
      setCancelTarget(null);
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '撤回流程失败');
    } finally {
      setCancelling(false);
    }
  };

  const columns: ColumnsType<BpmProcessInstanceRecord> = [
    { title: '实例编号', dataIndex: 'id', width: 90 },
    { title: '实例名称', dataIndex: 'name', width: 200, ellipsis: true },
    { title: '流程标识', dataIndex: 'modelKey', width: 140, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '分类编码', dataIndex: 'categoryCode', width: 120 },
    { title: '发起人 ID', dataIndex: 'startUserId', width: 100, render: (v: number) => `#${v}` },
    {
      title: '审批状态', dataIndex: 'status', width: 100,
      render: (s: number) => {
        const meta = BPM_STATUS_MAP[s] || { text: String(s), color: 'default' };
        return <Tag color={meta.color}>{meta.text}</Tag>;
      },
    },
    { title: '业务标识', dataIndex: 'businessKey', width: 140, render: (v?: string | null) => v || '-' },
    { title: '发起时间', dataIndex: 'createdAt', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    { title: '结束时间', dataIndex: 'endTime', width: 165, render: (v?: string | null) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: mode === 'my' ? 160 : 100, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onViewDetail(record.id)}>详情</Button>
          {mode === 'my' && record.status === 1 && (
            <Button type="link" size="small" danger icon={<StopOutlined />} onClick={() => openCancel(record)}>撤回</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={searchForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="name"><Input placeholder="流程实例名称" allowClear style={{ width: 180 }} /></Form.Item>
          <Form.Item name="status"><Select placeholder="审批状态" allowClear style={{ width: 130 }} options={INSTANCE_STATUS_OPTIONS} /></Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button>
              <Button onClick={() => { searchForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
        <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize, filters)}>刷新</Button>
      </div>
      <Table<BpmProcessInstanceRecord>
        rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1320 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
      />
      <Modal forceRender title={`撤回流程：${cancelTarget?.name || ''}`} open={Boolean(cancelTarget)} onCancel={() => setCancelTarget(null)} onOk={handleCancelSubmit} confirmLoading={cancelling} width={460}>
        <Form form={cancelForm} layout="vertical">
          <Form.Item name="reason" label="撤回原因（选填）" rules={[{ max: 500 }]}>
            <Input.TextArea rows={3} placeholder="请输入撤回取消该流程的原因" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
