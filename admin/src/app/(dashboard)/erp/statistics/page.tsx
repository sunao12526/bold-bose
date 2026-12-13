'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Card, Col, Row, Spin, Statistic, Table, Tag } from 'antd';
import {
  AccountBookOutlined,
  BarChartOutlined,
  InboxOutlined,
  PayCircleOutlined,
  ReloadOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { ChartsSection, ErpSummary, TrendPoint, WarehouseDistItem } from './ChartsSection';
import { bizTypeLabel } from '../warehouse/types';

interface TradeOrderBrief {
  id: number;
  orderTime: string;
  totalPrice: number; // 分
}
interface StockItem {
  id: number;
  productId: number;
  warehouseId: number;
  count: number;
}
interface StockRecordItem {
  id: number;
  productId: number;
  warehouseId: number;
  count: number;
  totalCount: number;
  bizType: string;
  bizNo: string;
  createdAt: string;
}
interface SimpleProduct {
  id: number;
  name: string;
  barCode: string;
}
interface SimpleWarehouse {
  id: number;
  name: string;
}

const EMPTY_SUMMARY: ErpSummary = {
  purchaseInCount: 0,
  purchaseInTotalPrice: 0,
  saleOutCount: 0,
  saleOutTotalPrice: 0,
  totalStockCount: 0,
  receiptTotalPrice: 0,
  paymentTotalPrice: 0,
};

const toYuan = (fen: number) => Math.round(fen || 0) / 100;

export default function ErpStatisticsPage() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<ErpSummary>(EMPTY_SUMMARY);
  const [purchaseOrders, setPurchaseOrders] = useState<TradeOrderBrief[]>([]);
  const [saleOrders, setSaleOrders] = useState<TradeOrderBrief[]>([]);
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [records, setRecords] = useState<StockRecordItem[]>([]);
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [warehouses, setWarehouses] = useState<SimpleWarehouse[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        axiosInstance.get('/erp/statistics/summary'),
        axiosInstance.get('/erp/trade-order/page', { params: { type: 'PURCHASE_IN', status: 20, page: 1, pageSize: 100 } }),
        axiosInstance.get('/erp/trade-order/page', { params: { type: 'SALE_OUT', status: 20, page: 1, pageSize: 100 } }),
        axiosInstance.get('/erp/stock/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/erp/stock/record-page', { params: { page: 1, pageSize: 15 } }),
        axiosInstance.get('/erp/product/simple-list'),
        axiosInstance.get('/erp/warehouse/simple-list'),
      ]);
      const [sumR, purR, salR, stkR, recR, proR, whR] = results;
      if (sumR.status === 'fulfilled' && sumR.value.data) setSummary({ ...EMPTY_SUMMARY, ...sumR.value.data });
      else if (sumR.status === 'rejected') message.error(sumR.reason?.message || '加载 ERP 统计概览失败');
      if (purR.status === 'fulfilled') setPurchaseOrders(Array.isArray(purR.value.data?.items) ? purR.value.data.items : []);
      if (salR.status === 'fulfilled') setSaleOrders(Array.isArray(salR.value.data?.items) ? salR.value.data.items : []);
      if (stkR.status === 'fulfilled') setStocks(Array.isArray(stkR.value.data?.items) ? stkR.value.data.items : []);
      if (recR.status === 'fulfilled') setRecords(Array.isArray(recR.value.data?.items) ? recR.value.data.items : []);
      if (proR.status === 'fulfilled') setProducts(Array.isArray(proR.value.data) ? proR.value.data : []);
      if (whR.status === 'fulfilled') setWarehouses(Array.isArray(whR.value.data) ? whR.value.data : []);
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, `${p.name}（${p.barCode}）`])), [products]);
  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);

  const trendData: TrendPoint[] = useMemo(() => {
    const map = new Map<string, { purchase: number; sale: number }>();
    purchaseOrders.forEach((o) => {
      const d = dayjs(o.orderTime).format('YYYY-MM-DD');
      const cur = map.get(d) || { purchase: 0, sale: 0 };
      cur.purchase += o.totalPrice || 0;
      map.set(d, cur);
    });
    saleOrders.forEach((o) => {
      const d = dayjs(o.orderTime).format('YYYY-MM-DD');
      const cur = map.get(d) || { purchase: 0, sale: 0 };
      cur.sale += o.totalPrice || 0;
      map.set(d, cur);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date, purchaseYuan: toYuan(v.purchase), saleYuan: toYuan(v.sale) }));
  }, [purchaseOrders, saleOrders]);

  const warehouseDist: WarehouseDistItem[] = useMemo(() => {
    const map = new Map<number, number>();
    stocks.forEach((s) => map.set(s.warehouseId, (map.get(s.warehouseId) || 0) + (s.count || 0)));
    return Array.from(map.entries())
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({ name: warehouseMap.get(id) || `仓库#${id}`, count }));
  }, [stocks, warehouseMap]);

  const topStocks = useMemo(() => [...stocks].sort((a, b) => b.count - a.count).slice(0, 15), [stocks]);
  const netCashFen = summary.receiptTotalPrice - summary.paymentTotalPrice;

  return (
    <div style={{ padding: 24 }}>
      <Spin spinning={loading}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}><BarChartOutlined style={{ marginRight: 8, color: '#1677ff' }} />ERP 进销存统计看板</h2>
          <Button icon={<ReloadOutlined />} onClick={loadAll}>刷新数据</Button>
        </div>

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={8}>
            <Card size="small"><Statistic title={`采购入库总额（${summary.purchaseInCount} 单）`} value={toYuan(summary.purchaseInTotalPrice)} precision={2} prefix={<ShoppingCartOutlined />} suffix="元" valueStyle={{ color: '#1677ff' }} /></Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card size="small"><Statistic title={`销售出库总额（${summary.saleOutCount} 单）`} value={toYuan(summary.saleOutTotalPrice)} precision={2} prefix={<ShopOutlined />} suffix="元" valueStyle={{ color: '#52c41a' }} /></Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card size="small"><Statistic title="实时库存总量" value={summary.totalStockCount} prefix={<InboxOutlined />} suffix="件" valueStyle={{ color: '#722ed1' }} /></Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card size="small"><Statistic title="累计财务收款" value={toYuan(summary.receiptTotalPrice)} precision={2} prefix={<WalletOutlined />} suffix="元" valueStyle={{ color: '#13c2c2' }} /></Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card size="small"><Statistic title="累计财务付款" value={toYuan(summary.paymentTotalPrice)} precision={2} prefix={<PayCircleOutlined />} suffix="元" valueStyle={{ color: '#fa8c16' }} /></Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card size="small"><Statistic title="财务收支净额（收款 - 付款）" value={toYuan(netCashFen)} precision={2} prefix={<AccountBookOutlined />} suffix="元" valueStyle={{ color: netCashFen >= 0 ? '#389e0d' : '#cf1322' }} /></Card>
          </Col>
        </Row>

        <ChartsSection summary={summary} trendData={trendData} warehouseDist={warehouseDist} />

        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} lg={10}>
            <Card title="库存明细 Top 15" size="small">
              <Table
                size="small"
                rowKey="id"
                pagination={false}
                dataSource={topStocks}
                columns={[
                  { title: '产品', dataIndex: 'productId', ellipsis: true, render: (id: number) => productMap.get(id) || `#${id}` },
                  { title: '仓库', dataIndex: 'warehouseId', width: 110, render: (id: number) => warehouseMap.get(id) || `#${id}` },
                  { title: '库存', dataIndex: 'count', width: 80, align: 'right' },
                ]}
              />
            </Card>
          </Col>
          <Col xs={24} lg={14}>
            <Card title="近期库存变动流水" size="small">
              <Table
                size="small"
                rowKey="id"
                pagination={false}
                scroll={{ x: 640 }}
                dataSource={records}
                columns={[
                  { title: '产品', dataIndex: 'productId', ellipsis: true, render: (id: number) => productMap.get(id) || `#${id}` },
                  { title: '仓库', dataIndex: 'warehouseId', width: 100, render: (id: number) => warehouseMap.get(id) || `#${id}` },
                  { title: '业务类型', dataIndex: 'bizType', width: 150, render: (t: string) => <Tag color="blue">{bizTypeLabel(t)}</Tag> },
                  {
                    title: '变动',
                    dataIndex: 'count',
                    width: 75,
                    render: (c: number) => <span style={{ fontWeight: 600, color: c >= 0 ? '#389e0d' : '#cf1322' }}>{c > 0 ? `+${c}` : c}</span>,
                  },
                  { title: '结存', dataIndex: 'totalCount', width: 70 },
                  { title: '时间', dataIndex: 'createdAt', width: 135, render: (t: string) => dayjs(t).format('MM-DD HH:mm:ss') },
                ]}
              />
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
}
