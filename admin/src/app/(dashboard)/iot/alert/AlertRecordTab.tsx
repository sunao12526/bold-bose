'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Form, Input, Modal, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  ALERT_LEVEL_OPTIONS,
  IotAlertRecord,
  SimpleDevice,
  SimpleProduct,
  fmtTime,
} from './types';

interface Props {
  active: boolean;
  products: SimpleProduct[];
  devices: SimpleDevice[];
}

export const AlertRecordTab: React.FC<Props> = ({ active, products, devices }) => {
  const { message } = App.useApp();
  const [filterForm] = Form.useForm();
  const [processForm] = Form.useForm();
  const [items, setItems] = useState<IotAlertRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState<IotAlertRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (filters.deviceId) params.deviceId = filters.deviceId;
      // 后端 IotAlertRecordQuerySchema 使用 z.coerce.boolean()，传 false 字符串会被转成 true，故仅在筛选已处理时传 true
      if (filters.processStatus === 'true') params.processStatus = true;
      const res = await axiosInstance.get('/iot/alert-record/page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载告警记录失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const openProcessModal = (record: IotAlertRecord) => {
    setProcessing(record);
    processForm.resetFields();
    processForm.setFieldsValue({ processRemark: '已确认并排查处理' });
  };

  const handleProcessOk = async () => {
    if (!processing) return;
    try {
      const values = await processForm.validateFields();
      setSaving(true);
      await axiosInstance.put(`/iot/alert-record/${processing.id}/process`, {
        processRemark: values.processRemark?.trim() || '已处理',
      });
      message.success('告警记录已标记为已处理');
      setProcessing(null);
      loadData();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '处理告警失败');
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnsType<IotAlertRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '触发规则', dataIndex: 'configName', width: 160, ellipsis: true, render: (v: string) => <b>{v}</b> },
    {
      title: '级别',
      dataIndex: 'level',
      width: 80,
      render: (lvl: number) => {
        const meta = ALERT_LEVEL_OPTIONS.find((o) => o.value === lvl);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? lvl}</Tag>;
      },
    },
    { title: '设备标识', dataIndex: 'deviceName', width: 140 },
    {
      title: '所属产品',
      dataIndex: 'productId',
      width: 140,
      ellipsis: true,
      render: (pid: number) => productMap.get(pid) || `产品 #${pid}`,
    },
    {
      title: '监测属性',
      dataIndex: 'identifier',
      width: 130,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '实测触发值',
      dataIndex: 'actualValue',
      width: 110,
      render: (v: string) => <Typography.Text type="danger" strong>{v}</Typography.Text>,
    },
    {
      title: '处理状态',
      dataIndex: 'processStatus',
      width: 95,
      render: (done: boolean) => <Tag color={done ? 'green' : 'volcano'}>{done ? '已处理' : '未处理'}</Tag>,
    },
    { title: '处理备注', dataIndex: 'processRemark', ellipsis: true, render: (v: string) => v || '-' },
    { title: '触发时间', dataIndex: 'createdAt', width: 160, render: fmtTime },
    { title: '处理时间', dataIndex: 'processTime', width: 160, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, r) => (
        <Button type="link" size="small" icon={<CheckOutlined />} disabled={r.processStatus} onClick={() => openProcessModal(r)}>
          {r.processStatus ? '已处理' : '处理'}
        </Button>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Form form={filterForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
          <Form.Item name="deviceId" label="触发设备">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 200 }}
              placeholder="全部设备"
              options={devices.map((d) => ({ value: d.id, label: `${d.deviceName} (#${d.id})` }))}
            />
          </Form.Item>
          <Form.Item name="processStatus" label="处理状态">
            <Select allowClear style={{ width: 130 }} placeholder="全部状态" options={[{ value: 'true', label: '已处理' }]} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
          </Space>
        </Form>
        <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1420 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <Modal
        forceRender
        title={processing ? `处理告警 - ${processing.configName}` : '处理告警'}
        open={!!processing}
        confirmLoading={saving}
        onCancel={() => setProcessing(null)}
        onOk={handleProcessOk}
      >
        <Form form={processForm} layout="vertical">
          <Form.Item name="processRemark" label="处理说明" rules={[{ required: true, message: '请输入处理说明' }, { max: 500, message: '最多 500 个字符' }]}>
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="请填写告警排查与处理结果" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
