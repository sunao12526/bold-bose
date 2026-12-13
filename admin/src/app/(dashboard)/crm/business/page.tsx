'use client';

export const dynamic = "force-dynamic";

import React, { useMemo, useState } from 'react';
import { Button, Card, Col, Form, Input, Popconfirm, Row, Select, Space, Statistic, Table, Tag, Tooltip, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, MessageOutlined, PlusOutlined, RiseOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { FollowUpDrawer } from '../customer/FollowUpDrawer';
import { BIZ_TYPE, CustomerSelect, fmtMoney, fmtTime, useCrmTable, useCustomerNameMap } from '../customer/shared';
import { BusinessFormModal } from './BusinessFormModal';
import { BusinessStatusModal } from './BusinessStatusModal';
import { BUSINESS_END_STATUS_OPTIONS, getEndStatusMeta, getStageMeta, getStatusTypeLabel } from './constants';

export default function CrmBusinessPage() {
  const { items, total, loading, reload, search, pagination } = useCrmTable('/crm/business/page');
  const customerMap = useCustomerNameMap();
  const [filterForm] = Form.useForm();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [statusRow, setStatusRow] = useState<any>(null);
  const [followRow, setFollowRow] = useState<any>(null);

  const summary = useMemo(() => {
    const pageAmount = items.reduce((acc, r) => acc + (Number(r.totalPrice) || 0), 0);
    const wonCount = items.filter((r) => r.endStatus === 1).length;
    const activeCount = items.filter((r) => !r.endStatus).length;
    return { pageAmount, wonCount, activeCount };
  }, [items]);

  const handleSearch = (v: any) =>
    search({
      name: v.name,
      ...(v.customerId ? { customerId: v.customerId } : {}),
      ...(v.endStatus ? { endStatus: v.endStatus } : {}),
    });

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/crm/business/${id}`);
      message.success('商机已删除');
      reload();
    } catch (err: any) {
      message.error(err?.message || '删除商机失败');
    }
  };

  const columns: ColumnsType<any> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '商机名称', dataIndex: 'name', width: 180, ellipsis: true, render: (v: string) => <b>{v}</b> },
    {
      title: '关联客户',
      dataIndex: 'customerId',
      width: 170,
      ellipsis: true,
      render: (id: number) => <Tag color="blue">{customerMap[id] || `客户 #${id}`}</Tag>,
    },
    {
      title: '状态组',
      dataIndex: 'statusTypeId',
      width: 130,
      render: (v: number | null) => getStatusTypeLabel(v),
    },
    {
      title: '当前阶段',
      dataIndex: 'statusId',
      width: 145,
      render: (v: number | null) => {
        const s = getStageMeta(v);
        return s ? <Tag color={s.color}>{s.label}{s.percent ? ` (${s.percent}%)` : ''}</Tag> : '-';
      },
    },
    {
      title: '商机总金额',
      dataIndex: 'totalPrice',
      width: 135,
      align: 'right',
      render: (v: number) => <span style={{ fontWeight: 600, color: '#cf1322' }}>{fmtMoney(v)}</span>,
    },
    {
      title: '产品总额',
      dataIndex: 'totalProductPrice',
      width: 125,
      align: 'right',
      render: (v: number) => fmtMoney(v),
    },
    {
      title: '整单折扣',
      dataIndex: 'discountPercent',
      width: 90,
      align: 'right',
      render: (v: number) => `${v ?? 0}%`,
    },
    {
      title: '结单状态',
      dataIndex: 'endStatus',
      width: 100,
      render: (v: number | null, r: any) => {
        const meta = getEndStatusMeta(v);
        if (!meta) return <Tag color="processing">进行中</Tag>;
        const tag = <Tag color={meta.color}>{meta.label}</Tag>;
        return r.endRemark ? <Tooltip title={`结单备注：${r.endRemark}`}>{tag}</Tooltip> : tag;
      },
    },
    { title: '预计成交', dataIndex: 'dealTime', width: 150, render: fmtTime },
    {
      title: '跟进状态',
      dataIndex: 'followUpStatus',
      width: 90,
      render: (v: boolean) => <Tag color={v ? 'green' : 'default'}>{v ? '已跟进' : '未跟进'}</Tag>,
    },
    { title: '下次联系', dataIndex: 'contactNextTime', width: 150, render: fmtTime },
    { title: '负责人', dataIndex: 'ownerUserId', width: 90, render: (v: number) => (v ? `用户 #${v}` : '-') },
    {
      title: '操作',
      key: 'actions',
      width: 300,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<RiseOutlined />} onClick={() => setStatusRow(r)}>
            推进
          </Button>
          <Button type="link" size="small" icon={<MessageOutlined />} onClick={() => setFollowRow(r)}>
            跟进
          </Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setFormOpen(true); }}>
            编辑
          </Button>
          <Popconfirm title="确认删除该商机？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}><Card size="small"><Statistic title="商机总数" value={total} /></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><Statistic title="当前页商机总额" value={fmtMoney(summary.pageAmount)} /></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><Statistic title="当前页进行中" value={summary.activeCount} /></Card></Col>
        <Col xs={12} sm={6}><Card size="small"><Statistic title="当前页已赢单" value={summary.wonCount} valueStyle={{ color: '#3f8600' }} /></Card></Col>
      </Row>

      <Card
        title="商机管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setFormOpen(true); }}>
            新增商机
          </Button>
        }
      >
        <Form form={filterForm} layout="inline" onFinish={handleSearch} style={{ marginBottom: 16, rowGap: 8 }}>
          <Form.Item name="name" label="商机名称"><Input allowClear placeholder="请输入商机名称" /></Form.Item>
          <Form.Item name="customerId" label="关联客户"><CustomerSelect style={{ width: 220 }} placeholder="按关联客户筛选" /></Form.Item>
          <Form.Item name="endStatus" label="结单状态">
            <Select allowClear style={{ width: 130 }} placeholder="全部"
              options={BUSINESS_END_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); search({}); }}>重置</Button>
          </Space>
        </Form>

        <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={items} pagination={pagination} scroll={{ x: 1900 }} />
      </Card>

      <BusinessFormModal open={formOpen} record={editing} onClose={() => setFormOpen(false)} onSaved={reload} />
      <BusinessStatusModal open={!!statusRow} record={statusRow} onClose={() => setStatusRow(null)} onSaved={reload} />
      <FollowUpDrawer open={!!followRow} bizType={BIZ_TYPE.BUSINESS} bizId={followRow?.id ?? null}
        title={followRow?.name || ''} onClose={() => setFollowRow(null)} onChanged={reload} />
    </div>
  );
}
