'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  App,
  Button,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
} from 'antd';
import { ReloadOutlined, UnlockOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  BIZ_TYPE_MAP,
  BrokerageRecordItem,
  RECORD_STATUS_MAP,
  formatSignedYuan,
  formatYuan,
} from './types';

interface Props {
  active: boolean;
}

export const RecordTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [list, setList] = useState<BrokerageRecordItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{
    userId?: number | null;
    bizType?: number;
    status?: number;
  }>({});

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (filters.userId) params.userId = filters.userId;
      if (filters.bizType !== undefined) params.bizType = filters.bizType;
      if (filters.status !== undefined) params.status = filters.status;
      const res = await axiosInstance.get('/mall/brokerage/record/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载佣金流水失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, message]);

  useEffect(() => {
    if (active) fetchRecords();
  }, [active, fetchRecords]);

  const handleUnfreeze = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/brokerage/record/${id}/unfreeze`);
      message.success('佣金已解冻并转入可用余额');
      fetchRecords();
    } catch (err: any) {
      message.error(err?.message || '解冻失败');
    }
  };

  const columns: ColumnsType<BrokerageRecordItem> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '推广员 ID',
      dataIndex: 'userId',
      width: 100,
      render: (id: number) => <Tag color="blue">#{id}</Tag>,
    },
    {
      title: '业务类型',
      dataIndex: 'bizType',
      width: 125,
      render: (val: number) => {
        const meta = BIZ_TYPE_MAP[val];
        return <Tag color={meta?.color || 'default'}>{meta?.label || `类型 ${val}`}</Tag>;
      },
    },
    {
      title: '标题 / 业务说明',
      key: 'title',
      width: 240,
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 500 }}>
            {r.title} <span style={{ color: '#8c8c8c', fontSize: 12 }}>({r.bizId})</span>
          </div>
          {r.description && (
            <Tooltip title={r.description}>
              <div
                style={{
                  fontSize: 12,
                  color: '#8c8c8c',
                  maxWidth: 220,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {r.description}
              </div>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: '佣金变动',
      dataIndex: 'price',
      width: 115,
      render: (val: number) => (
        <span style={{ color: val >= 0 ? '#389e0d' : '#cf1322', fontWeight: 600 }}>
          {formatSignedYuan(val)}
        </span>
      ),
    },
    {
      title: '变动后余额',
      dataIndex: 'totalPrice',
      width: 115,
      render: (val: number) => formatYuan(val),
    },
    {
      title: '来源会员',
      key: 'source',
      width: 130,
      render: (_, r) =>
        r.sourceUserId ? (
          <span style={{ fontSize: 12 }}>
            #{r.sourceUserId}
            {r.sourceUserLevel ? ` (${r.sourceUserLevel}级)` : ''}
          </span>
        ) : (
          '-'
        ),
    },
    {
      title: '冻结 / 解冻时间',
      key: 'freeze',
      width: 170,
      render: (_, r) => (
        <div style={{ fontSize: 12 }}>
          <div>冻结天数：{r.frozenDays ?? 0} 天</div>
          <div style={{ color: '#8c8c8c' }}>
            {r.unfreezeTime ? dayjs(r.unfreezeTime).format('YYYY-MM-DD HH:mm') : '-'}
          </div>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 95,
      render: (val: number) => {
        const meta = RECORD_STATUS_MAP[val];
        return <Tag color={meta?.color || 'default'}>{meta?.label || `状态 ${val}`}</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      width: 110,
      fixed: 'right',
      render: (_, r) =>
        r.status === 0 ? (
          <Popconfirm
            title="确认手动解冻该笔佣金并转入推广员可用余额？"
            onConfirm={() => handleUnfreeze(r.id)}
            okText="确认解冻"
            cancelText="取消"
          >
            <Button type="link" size="small" icon={<UnlockOutlined />}>
              手动解冻
            </Button>
          </Popconfirm>
        ) : (
          <span style={{ color: '#bfbfbf', fontSize: 12 }}>—</span>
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
          placeholder="业务类型"
          style={{ width: 150 }}
          allowClear
          value={filters.bizType}
          onChange={(val) => {
            setPage(1);
            setFilters((p) => ({ ...p, bizType: val }));
          }}
          options={[
            { label: '一级推广佣金', value: 1 },
            { label: '二级推广佣金', value: 2 },
            { label: '佣金提现', value: 3 },
          ]}
        />
        <Select
          placeholder="结算状态"
          style={{ width: 130 }}
          allowClear
          value={filters.status}
          onChange={(val) => {
            setPage(1);
            setFilters((p) => ({ ...p, status: val }));
          }}
          options={[
            { label: '待结算', value: 0 },
            { label: '已结算', value: 1 },
            { label: '已取消', value: 2 },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={fetchRecords}>刷新</Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1480 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条佣金记录`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />
    </>
  );
};
