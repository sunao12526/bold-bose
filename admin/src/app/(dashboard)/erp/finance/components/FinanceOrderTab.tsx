'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Descriptions,
  Drawer,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  DeleteOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  errMsg,
  formatYuan,
  ORDER_STATUS_META,
  ORDER_STATUS_OPTIONS,
  toNameMap,
  type ErpFinanceItem,
  type ErpFinanceOrder,
  type PageResult,
} from '../../purchase/components/shared';
import { useErpOptions } from '../../purchase/components/useErpOptions';
import FinanceOrderModal from './FinanceOrderModal';

interface Props {
  type: 'RECEIPT' | 'PAYMENT';
  typeLabel: string;
  partnerKind: 'customer' | 'supplier';
  partnerLabel: string;
}

/** 收款单 / 付款单通用 Tab（/erp/finance-order/page、POST、PUT/:id/status、DELETE/:id） */
export default function FinanceOrderTab({ type, typeLabel, partnerKind, partnerLabel }: Props) {
  const { options, reload: reloadOptions } = useErpOptions([partnerKind, 'account']);
  const partners = options[partnerKind];
  const [filters, setFilters] = useState<{ no?: string; status?: number; partnerId?: number }>({});
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<ErpFinanceOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [detail, setDetail] = useState<ErpFinanceOrder | null>(null);

  const maps = useMemo(
    () => ({
      partner: toNameMap(partners),
      account: toNameMap(options.account),
    }),
    [partners, options.account],
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<PageResult<ErpFinanceOrder>>('/erp/finance-order/page', {
        params: { page, pageSize, type, ...query },
      });
      setData(res.data?.items ?? []);
      setTotal(res.data?.total ?? 0);
    } catch (e) {
      message.error(errMsg(e, `加载${typeLabel}失败`));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, type, typeLabel, query]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const doSearch = () => {
    setPage(1);
    setQuery(filters);
  };

  const handleRefresh = () => {
    reloadOptions();
    fetchData();
  };

  const changeStatus = async (r: ErpFinanceOrder, status: 10 | 20) => {
    try {
      await axiosInstance.put(`/erp/finance-order/${r.id}/status`, { status });
      message.success(status === 20 ? '审核成功' : '反审核成功');
      fetchData();
    } catch (e) {
      message.error(errMsg(e, '状态变更失败'));
    }
  };

  const handleDelete = async (r: ErpFinanceOrder) => {
    try {
      await axiosInstance.delete(`/erp/finance-order/${r.id}`);
      message.success('删除成功');
      if (data.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
    } catch (e) {
      message.error(errMsg(e, '删除失败'));
    }
  };

  const columns: ColumnsType<ErpFinanceOrder> = [
    { title: '单据编号', dataIndex: 'no', width: 200 },
    {
      title: partnerLabel,
      dataIndex: 'partnerId',
      render: (v) => maps.partner[v] ?? `#${v}`,
    },
    {
      title: '结算账户',
      dataIndex: 'accountId',
      render: (v) => maps.account[v] ?? `#${v}`,
    },
    {
      title: '单据日期',
      dataIndex: 'financeTime',
      width: 165,
      render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '合计金额',
      dataIndex: 'totalPrice',
      width: 120,
      render: (v) => formatYuan(v),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (v) => <Tag color={ORDER_STATUS_META[v]?.color}>{ORDER_STATUS_META[v]?.label ?? v}</Tag>,
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v) => v || '-' },
    {
      title: '操作',
      width: 240,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setDetail(r)}>
            详情
          </Button>
          {r.status === 10 ? (
            <>
              <Popconfirm title={`确认审核该${typeLabel}？`} onConfirm={() => changeStatus(r, 20)}>
                <Button type="link" size="small" icon={<CheckCircleOutlined />}>
                  审核
                </Button>
              </Popconfirm>
              <Popconfirm title={`确认删除该${typeLabel}？`} onConfirm={() => handleDelete(r)}>
                <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                  删除
                </Button>
              </Popconfirm>
            </>
          ) : (
            <Popconfirm title={`确认反审核该${typeLabel}？`} onConfirm={() => changeStatus(r, 10)}>
              <Button type="link" size="small" danger icon={<RollbackOutlined />}>
                反审核
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const detailStatus = detail ? ORDER_STATUS_META[detail.status] : undefined;

  return (
    <Card variant="borderless" styles={{ body: { padding: 0 } }}>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          allowClear
          placeholder="单据编号"
          style={{ width: 180 }}
          onPressEnter={doSearch}
          onChange={(e) => setFilters((f) => ({ ...f, no: e.target.value || undefined }))}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder={partnerLabel}
          style={{ width: 180 }}
          options={partners.map((p) => ({ value: p.id, label: p.name }))}
          onChange={(v) => setFilters((f) => ({ ...f, partnerId: v }))}
        />
        <Select
          allowClear
          placeholder="状态"
          style={{ width: 110 }}
          options={ORDER_STATUS_OPTIONS}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
        />
        <Button type="primary" onClick={doSearch}>
          查询
        </Button>
        <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
          刷新
        </Button>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            reloadOptions();
            setModalOpen(true);
          }}
        >
          新增{typeLabel}
        </Button>
      </Space>

      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={data}
        scroll={{ x: 1050 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />

      <FinanceOrderModal
        open={modalOpen}
        type={type}
        typeLabel={typeLabel}
        partnerLabel={partnerLabel}
        partners={partners}
        accounts={options.account}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          fetchData();
        }}
      />

      <Drawer title={`${typeLabel}详情`} open={!!detail} width={720} onClose={() => setDetail(null)}>
        {detail && (
          <>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="单据编号">{detail.no}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={detailStatus?.color}>{detailStatus?.label ?? detail.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label={partnerLabel}>
                {maps.partner[detail.partnerId] ?? `#${detail.partnerId}`}
              </Descriptions.Item>
              <Descriptions.Item label="结算账户">
                {maps.account[detail.accountId] ?? `#${detail.accountId}`}
              </Descriptions.Item>
              <Descriptions.Item label="单据日期">
                {dayjs(detail.financeTime).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="合计金额">{formatYuan(detail.totalPrice)}</Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>
                {detail.remark || '-'}
              </Descriptions.Item>
            </Descriptions>
            <Table<ErpFinanceItem>
              rowKey={(_, i) => String(i)}
              size="small"
              pagination={false}
              dataSource={Array.isArray(detail.items) ? detail.items : []}
              columns={[
                { title: '关联单据 ID', dataIndex: 'bizId', width: 110, render: (v) => v ?? '-' },
                { title: '关联单据编号', dataIndex: 'bizNo', render: (v) => v || '-' },
                { title: '金额', dataIndex: 'price', width: 130, render: (v) => formatYuan(v) },
                { title: '备注', dataIndex: 'remark', render: (v) => v || '-' },
              ]}
            />
          </>
        )}
      </Drawer>
    </Card>
  );
}
