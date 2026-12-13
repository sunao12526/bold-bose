'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Popconfirm, Select, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined, DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, RollbackOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import OrderFormModal from './OrderFormModal';
import OrderDetailDrawer from './OrderDetailDrawer';
import { useErpOptions } from './useErpOptions';
import {
  errMsg, formatYuan, ORDER_STATUS_META, ORDER_STATUS_OPTIONS, toNameMap, type ErpTradeOrder, type PageResult,
} from './shared';

interface Props {
  /** 单据类型：PURCHASE_ORDER | PURCHASE_IN | PURCHASE_RETURN | SALE_ORDER | SALE_OUT | SALE_RETURN */
  type: string;
  typeLabel: string;
  partnerKind: 'supplier' | 'customer';
  partnerLabel: string;
}

/** 采购/销售单据通用 Tab：列表、新增/编辑、详情、审核/反审核、删除 */
export default function TradeOrderTab({ type, typeLabel, partnerKind, partnerLabel }: Props) {
  const { options, reload: reloadOptions } = useErpOptions(['product', 'warehouse', partnerKind, 'account']);
  const partners = options[partnerKind];
  const affectsStock = type !== 'PURCHASE_ORDER' && type !== 'SALE_ORDER';
  const [filters, setFilters] = useState<{ no?: string; status?: number; partnerId?: number }>({});
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<ErpTradeOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ErpTradeOrder | null>(null);
  const [detail, setDetail] = useState<ErpTradeOrder | null>(null);

  const maps = useMemo(
    () => ({
      partner: toNameMap(partners),
      account: toNameMap(options.account),
      product: toNameMap(options.product),
      warehouse: toNameMap(options.warehouse),
    }),
    [partners, options.account, options.product, options.warehouse],
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<PageResult<ErpTradeOrder>>('/erp/trade-order/page', {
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

  const doSearch = () => { setPage(1); setQuery(filters); };

  const handleRefresh = () => {
    reloadOptions();
    fetchData();
  };

  const openDetail = async (r: ErpTradeOrder) => {
    setDetail(r);
    try {
      const res = await axiosInstance.get<ErpTradeOrder>(`/erp/trade-order/${r.id}`);
      if (res.data) setDetail(res.data);
    } catch {
      // 回退展示列表已有数据
    }
  };

  const changeStatus = async (r: ErpTradeOrder, status: 10 | 20) => {
    try {
      await axiosInstance.put(`/erp/trade-order/${r.id}/status`, { status });
      message.success(status === 20 ? '审核成功' : '反审核成功');
      fetchData();
    } catch (e) {
      message.error(errMsg(e, '状态变更失败'));
    }
  };

  const handleDelete = async (r: ErpTradeOrder) => {
    try {
      await axiosInstance.delete(`/erp/trade-order/${r.id}`);
      message.success('删除成功');
      if (data.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
    } catch (e) {
      message.error(errMsg(e, '删除失败'));
    }
  };

  const columns: ColumnsType<ErpTradeOrder> = [
    { title: '单据编号', dataIndex: 'no', width: 200 },
    { title: partnerLabel, dataIndex: 'partnerId', render: (v) => (v ? maps.partner[v] ?? `#${v}` : '-') },
    { title: '单据日期', dataIndex: 'orderTime', width: 160, render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm') },
    { title: '总数量', dataIndex: 'totalCount', width: 80 },
    { title: '其它费用', dataIndex: 'otherPrice', width: 100, render: (v) => formatYuan(v) },
    { title: '总金额', dataIndex: 'totalPrice', width: 110, render: (v) => formatYuan(v) },
    {
      title: '状态', dataIndex: 'status', width: 90,
      render: (v) => <Tag color={ORDER_STATUS_META[v]?.color}>{ORDER_STATUS_META[v]?.label ?? v}</Tag>,
    },
    {
      title: '操作', width: 300, fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openDetail(r)}>详情</Button>
          {r.status === 10 ? (
            <>
              <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { reloadOptions(); setEditing(r); setModalOpen(true); }}>编辑</Button>
              <Popconfirm title={affectsStock ? '确认审核该单据？审核后将联动库存' : '确认审核该单据？'} onConfirm={() => changeStatus(r, 20)}>
                <Button type="link" size="small" icon={<CheckCircleOutlined />}>审核</Button>
              </Popconfirm>
              <Popconfirm title="确认删除该单据？" onConfirm={() => handleDelete(r)}>
                <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
              </Popconfirm>
            </>
          ) : (
            <Popconfirm title={affectsStock ? '确认反审核该单据？将回退库存' : '确认反审核该单据？'} onConfirm={() => changeStatus(r, 10)}>
              <Button type="link" size="small" danger icon={<RollbackOutlined />}>反审核</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Card variant="borderless" styles={{ body: { padding: 0 } }}>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="单据编号" style={{ width: 180 }} onPressEnter={doSearch}
          onChange={(e) => setFilters((f) => ({ ...f, no: e.target.value || undefined }))} />
        <Select allowClear showSearch optionFilterProp="label" placeholder={partnerLabel} style={{ width: 180 }}
          options={partners.map((p) => ({ value: p.id, label: p.name }))}
          onChange={(v) => setFilters((f) => ({ ...f, partnerId: v }))} />
        <Select allowClear placeholder="状态" style={{ width: 110 }} options={ORDER_STATUS_OPTIONS}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))} />
        <Button type="primary" onClick={doSearch}>查询</Button>
        <Button icon={<ReloadOutlined />} onClick={handleRefresh}>刷新</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { reloadOptions(); setEditing(null); setModalOpen(true); }}>
          新增{typeLabel}
        </Button>
      </Space>
      <Table
        rowKey="id" size="middle" loading={loading} columns={columns} dataSource={data} scroll={{ x: 1100 }}
        pagination={{
          current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />
      <OrderFormModal
        open={modalOpen} editing={editing} type={type} typeLabel={typeLabel} partnerLabel={partnerLabel}
        products={options.product} warehouses={options.warehouse} partners={partners} accounts={options.account}
        priceField={partnerKind === 'supplier' ? 'purchasePrice' : 'salePrice'}
        onClose={() => setModalOpen(false)}
        onSaved={() => { setModalOpen(false); fetchData(); }}
      />
      <OrderDetailDrawer
        order={detail} typeLabel={typeLabel} partnerLabel={partnerLabel} partnerMap={maps.partner}
        accountMap={maps.account} productMap={maps.product} warehouseMap={maps.warehouse}
        onClose={() => setDetail(null)}
      />
    </Card>
  );
}
