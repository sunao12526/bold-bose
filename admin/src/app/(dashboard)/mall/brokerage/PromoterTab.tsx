'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  App,
  Button,
  Form,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'antd';
import {
  DisconnectOutlined,
  LinkOutlined,
  ReloadOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BrokerageUserRecord, formatYuan } from './types';

interface Props {
  active: boolean;
}

export const PromoterTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [list, setList] = useState<BrokerageUserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{
    userId?: number | null;
    bindUserId?: number | null;
    brokerageEnabled?: boolean;
  }>({});

  const [enableModalOpen, setEnableModalOpen] = useState(false);
  const [enableSubmitting, setEnableSubmitting] = useState(false);
  const [enableForm] = Form.useForm();

  const [bindModalOpen, setBindModalOpen] = useState(false);
  const [bindTarget, setBindTarget] = useState<BrokerageUserRecord | null>(null);
  const [bindSubmitting, setBindSubmitting] = useState(false);
  const [bindForm] = Form.useForm();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.userId) params.userId = filters.userId;
      if (filters.bindUserId) params.bindUserId = filters.bindUserId;
      if (typeof filters.brokerageEnabled === 'boolean') {
        params.brokerageEnabled = filters.brokerageEnabled;
      }
      const res = await axiosInstance.get('/mall/brokerage/user/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载推广员列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) fetchUsers();
  }, [active, fetchUsers]);

  const handleToggleEnabled = async (record: BrokerageUserRecord, enabled: boolean) => {
    try {
      await axiosInstance.put('/mall/brokerage/user/update-enabled', {
        userId: record.userId,
        enabled,
      });
      message.success(enabled ? '已开通推广资格' : '已关闭推广资格');
      fetchUsers();
    } catch (err: any) {
      message.error(err?.message || '更新推广资格失败');
    }
  };

  const handleSaveEnable = async (values: { userId: number; enabled: boolean }) => {
    setEnableSubmitting(true);
    try {
      await axiosInstance.put('/mall/brokerage/user/update-enabled', {
        userId: Number(values.userId),
        enabled: Boolean(values.enabled),
      });
      message.success('设置推广资格成功');
      setEnableModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      message.error(err?.message || '设置推广资格失败');
    } finally {
      setEnableSubmitting(false);
    }
  };

  const openBindModal = (record: BrokerageUserRecord) => {
    setBindTarget(record);
    bindForm.resetFields();
    bindForm.setFieldsValue({ bindUserId: record.bindUserId ?? null });
    setBindModalOpen(true);
  };

  const handleSaveBind = async (values: { bindUserId?: number | null }) => {
    if (!bindTarget) return;
    setBindSubmitting(true);
    try {
      const bindUserId =
        values.bindUserId !== undefined && values.bindUserId !== null
          ? Number(values.bindUserId)
          : null;
      await axiosInstance.put('/mall/brokerage/user/update-bind', {
        userId: bindTarget.userId,
        bindUserId,
      });
      message.success(bindUserId === null ? '已清除上级绑定' : '修改上级推广人成功');
      setBindModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      message.error(err?.message || '修改绑定关系失败');
    } finally {
      setBindSubmitting(false);
    }
  };

  const handleClearBind = async (userId: number) => {
    try {
      await axiosInstance.put('/mall/brokerage/user/update-bind', {
        userId,
        bindUserId: null,
      });
      message.success('已清除上级绑定');
      fetchUsers();
    } catch (err: any) {
      message.error(err?.message || '解绑失败');
    }
  };

  const columns: ColumnsType<BrokerageUserRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '会员 ID',
      dataIndex: 'userId',
      width: 110,
      render: (id: number) => <Tag color="blue">#{id}</Tag>,
    },
    {
      title: '上级推广人',
      key: 'bindUser',
      width: 190,
      render: (_, r) =>
        r.bindUserId ? (
          <div>
            <Tag color="geekblue">上级 #{r.bindUserId}</Tag>
            {r.bindUserTime && (
              <div style={{ fontSize: 12, color: '#8c8c8c' }}>
                {dayjs(r.bindUserTime).format('YYYY-MM-DD HH:mm')}
              </div>
            )}
          </div>
        ) : (
          <span style={{ color: '#bfbfbf' }}>无上级</span>
        ),
    },
    {
      title: '推广资格',
      key: 'brokerageEnabled',
      width: 170,
      render: (_, r) => (
        <div>
          <Switch
            checked={r.brokerageEnabled}
            checkedChildren="已开通"
            unCheckedChildren="未开通"
            onChange={(checked) => handleToggleEnabled(r, checked)}
          />
          {r.brokerageTime && (
            <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
              {dayjs(r.brokerageTime).format('YYYY-MM-DD HH:mm')}
            </div>
          )}
        </div>
      ),
    },
    {
      title: '可用佣金',
      dataIndex: 'price',
      width: 120,
      render: (val: number) => (
        <span style={{ color: '#389e0d', fontWeight: 600 }}>{formatYuan(val)}</span>
      ),
    },
    {
      title: '冻结佣金',
      dataIndex: 'frozenPrice',
      width: 120,
      render: (val: number) => (
        <span style={{ color: '#d46b08', fontWeight: 500 }}>{formatYuan(val)}</span>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      width: 190,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" icon={<LinkOutlined />} onClick={() => openBindModal(r)}>
            修改上级
          </Button>
          {r.bindUserId && (
            <Popconfirm
              title={`确定清除会员 #${r.userId} 的上级绑定吗？`}
              onConfirm={() => handleClearBind(r.userId)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" danger icon={<DisconnectOutlined />}>
                解绑
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Space wrap>
          <InputNumber
            placeholder="会员 ID"
            min={1}
            precision={0}
            style={{ width: 140 }}
            value={filters.userId ?? undefined}
            onChange={(val) => {
              setPage(1);
              setFilters((p) => ({ ...p, userId: val }));
            }}
          />
          <InputNumber
            placeholder="上级推广人 ID"
            min={1}
            precision={0}
            style={{ width: 160 }}
            value={filters.bindUserId ?? undefined}
            onChange={(val) => {
              setPage(1);
              setFilters((p) => ({ ...p, bindUserId: val }));
            }}
          />
          <Select
            placeholder="推广资格"
            style={{ width: 130 }}
            allowClear
            value={filters.brokerageEnabled}
            onChange={(val) => {
              setPage(1);
              setFilters((p) => ({ ...p, brokerageEnabled: val }));
            }}
            options={[
              { label: '已开通', value: true },
              { label: '未开通', value: false },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={fetchUsers}>刷新</Button>
        </Space>
        <Button
          type="primary"
          icon={<UserAddOutlined />}
          onClick={() => {
            enableForm.resetFields();
            enableForm.setFieldsValue({ enabled: true });
            setEnableModalOpen(true);
          }}
        >
          设置推广员资格
        </Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1150 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 位推广员`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />

      <Modal
        title="开通 / 设置会员推广资格"
        open={enableModalOpen}
        onCancel={() => setEnableModalOpen(false)}
        onOk={() => enableForm.submit()}
        confirmLoading={enableSubmitting}
        forceRender
      >
        <Form form={enableForm} layout="vertical" onFinish={handleSaveEnable}>
          <Form.Item name="userId" label="会员 ID" rules={[{ required: true, message: '请输入会员 ID' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="输入目标会员 ID" />
          </Form.Item>
          <Form.Item name="enabled" label="推广资格" valuePropName="checked">
            <Switch checkedChildren="开通" unCheckedChildren="关闭" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={bindTarget ? `修改会员 #${bindTarget.userId} 的上级推广人` : '修改上级推广人'}
        open={bindModalOpen}
        onCancel={() => setBindModalOpen(false)}
        onOk={() => bindForm.submit()}
        confirmLoading={bindSubmitting}
        forceRender
      >
        <Form form={bindForm} layout="vertical" onFinish={handleSaveBind}>
          <Form.Item
            name="bindUserId"
            label="上级推广人会员 ID（留空表示解除上级绑定）"
            extra="目标上级须已开通分销推广资格，且不能形成循环绑定。"
          >
            <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="输入上级会员 ID，或留空解绑" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
