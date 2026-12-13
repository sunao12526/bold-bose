'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
  Space,
  Table,
  Tag,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  BrokerageWithdrawItem,
  WITHDRAW_STATUS_MAP,
  WITHDRAW_TYPE_MAP,
  formatYuan,
} from './types';

interface Props {
  active: boolean;
}

export const WithdrawTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [list, setList] = useState<BrokerageWithdrawItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{
    userId?: number | null;
    type?: number;
    status?: number;
  }>({});

  const [auditTarget, setAuditTarget] = useState<BrokerageWithdrawItem | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditSubmitting, setAuditSubmitting] = useState(false);
  const [auditForm] = Form.useForm();
  const approvedValue = Form.useWatch('approved', auditForm);

  const fetchWithdraws = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.userId) params.userId = filters.userId;
      if (filters.type !== undefined) params.type = filters.type;
      if (filters.status !== undefined) params.status = filters.status;
      const res = await axiosInstance.get('/mall/brokerage/withdraw/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载提现记录失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) fetchWithdraws();
  }, [active, fetchWithdraws]);

  const openAuditModal = (record: BrokerageWithdrawItem, approved: boolean) => {
    setAuditTarget(record);
    auditForm.resetFields();
    auditForm.setFieldsValue({ approved, auditReason: '' });
    setAuditModalOpen(true);
  };

  const handleAuditSubmit = async (values: { approved: boolean; auditReason?: string }) => {
    if (!auditTarget) return;
    setAuditSubmitting(true);
    try {
      const payload: { approved: boolean; auditReason?: string } = {
        approved: Boolean(values.approved),
      };
      if (values.auditReason?.trim()) {
        payload.auditReason = values.auditReason.trim();
      }
      await axiosInstance.put(`/mall/brokerage/withdraw/${auditTarget.id}/audit`, payload);
      message.success(values.approved ? '已审核通过' : '已驳回并退回可用佣金');
      setAuditModalOpen(false);
      fetchWithdraws();
    } catch (err: any) {
      message.error(err?.message || '审核提现申请失败');
    } finally {
      setAuditSubmitting(false);
    }
  };

  const columns: ColumnsType<BrokerageWithdrawItem> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '推广员 ID',
      dataIndex: 'userId',
      width: 100,
      render: (id: number) => <Tag color="blue">#{id}</Tag>,
    },
    {
      title: '提现方式',
      dataIndex: 'type',
      width: 105,
      render: (val: number) => {
        const meta = WITHDRAW_TYPE_MAP[val];
        return <Tag color={meta?.color || 'default'}>{meta?.label || `方式 ${val}`}</Tag>;
      },
    },
    {
      title: '提现金额（总额 / 手续费 / 实到）',
      key: 'amount',
      width: 220,
      render: (_, r) => (
        <div style={{ fontSize: 12 }}>
          <div>
            申请总额：<strong style={{ color: '#cf1322' }}>{formatYuan(r.totalPrice)}</strong>
          </div>
          <div style={{ color: '#8c8c8c' }}>
            手续费 {formatYuan(r.feePrice)} · 实到 {formatYuan(r.price)}
          </div>
        </div>
      ),
    },
    {
      title: '收款账户信息',
      key: 'account',
      width: 210,
      render: (_, r) =>
        r.name || r.accountNo || r.bankName ? (
          <div style={{ fontSize: 12 }}>
            {r.name && <div>姓名：{r.name}</div>}
            {r.bankName && <div>银行：{r.bankName}</div>}
            {r.accountNo && <div>账号：{r.accountNo}</div>}
          </div>
        ) : (
          <span style={{ color: '#bfbfbf' }}>默认账户</span>
        ),
    },
    {
      title: '审核状态',
      dataIndex: 'status',
      width: 105,
      render: (val: number) => {
        const meta = WITHDRAW_STATUS_MAP[val];
        return <Tag color={meta?.color || 'default'}>{meta?.label || `状态 ${val}`}</Tag>;
      },
    },
    {
      title: '审核备注 / 时间',
      key: 'audit',
      width: 190,
      render: (_, r) =>
        r.auditTime || r.auditReason ? (
          <div style={{ fontSize: 12 }}>
            <div>{r.auditReason || '-'}</div>
            {r.auditTime && (
              <div style={{ color: '#8c8c8c' }}>
                {dayjs(r.auditTime).format('YYYY-MM-DD HH:mm:ss')}
              </div>
            )}
          </div>
        ) : (
          <span style={{ color: '#bfbfbf' }}>待审核</span>
        ),
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, r) =>
        r.status === 0 ? (
          <Space>
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => openAuditModal(r, true)}
            >
              通过
            </Button>
            <Button
              type="link"
              size="small"
              danger
              icon={<CloseCircleOutlined />}
              onClick={() => openAuditModal(r, false)}
            >
              驳回
            </Button>
          </Space>
        ) : (
          <span style={{ color: '#bfbfbf', fontSize: 12 }}>已处理</span>
        ),
    },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <InputNumber
          placeholder="推广员 ID"
          min={1}
          precision={0}
          style={{ width: 140 }}
          value={filters.userId ?? undefined}
          onChange={(val) => {
            setPage(1);
            setFilters((p) => ({ ...p, userId: val }));
          }}
        />
        <Select
          placeholder="提现方式"
          style={{ width: 130 }}
          allowClear
          value={filters.type}
          onChange={(val) => {
            setPage(1);
            setFilters((p) => ({ ...p, type: val }));
          }}
          options={[
            { label: '会员钱包', value: 1 },
            { label: '银行卡', value: 2 },
            { label: '微信', value: 3 },
            { label: '支付宝', value: 4 },
          ]}
        />
        <Select
          placeholder="审核状态"
          style={{ width: 130 }}
          allowClear
          value={filters.status}
          onChange={(val) => {
            setPage(1);
            setFilters((p) => ({ ...p, status: val }));
          }}
          options={[
            { label: '审核中', value: 0 },
            { label: '审核通过', value: 10 },
            { label: '审核驳回', value: 20 },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={fetchWithdraws}>刷新</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1360 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条提现申请`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />

      <Modal
        title={auditTarget ? `审核提现申请 #${auditTarget.id}` : '审核提现申请'}
        open={auditModalOpen}
        onCancel={() => setAuditModalOpen(false)}
        onOk={() => auditForm.submit()}
        confirmLoading={auditSubmitting}
        forceRender
      >
        {auditTarget && (
          <Descriptions size="small" column={2} bordered style={{ marginBottom: 16 }}>
            <Descriptions.Item label="推广员">#{auditTarget.userId}</Descriptions.Item>
            <Descriptions.Item label="提现方式">
              {WITHDRAW_TYPE_MAP[auditTarget.type]?.label || `方式 ${auditTarget.type}`}
            </Descriptions.Item>
            <Descriptions.Item label="申请总额">{formatYuan(auditTarget.totalPrice)}</Descriptions.Item>
            <Descriptions.Item label="实到金额">{formatYuan(auditTarget.price)}</Descriptions.Item>
          </Descriptions>
        )}
        {approvedValue === false && auditTarget && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            message={`驳回后，申请总额 ${formatYuan(auditTarget.totalPrice)} 将自动退回至推广员可用佣金余额。`}
          />
        )}
        <Form form={auditForm} layout="vertical" onFinish={handleAuditSubmit}>
          <Form.Item name="approved" label="审核结果" rules={[{ required: true }]}>
            <Radio.Group>
              <Radio value={true}>审核通过</Radio>
              <Radio value={false}>审核驳回（退回余额）</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item name="auditReason" label="审核说明">
            <Input.TextArea
              rows={3}
              maxLength={255}
              showCount
              placeholder="选填，默认记录为“审核通过”或“审核驳回”"
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
