'use client';

import React from 'react';
import { Card, Col, Empty, Row } from 'antd';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ErpSummary {
  purchaseInCount: number;
  purchaseInTotalPrice: number; // 分
  saleOutCount: number;
  saleOutTotalPrice: number; // 分
  totalStockCount: number;
  receiptTotalPrice: number; // 分
  paymentTotalPrice: number; // 分
}

export interface TrendPoint {
  date: string;
  purchaseYuan: number;
  saleYuan: number;
}

export interface WarehouseDistItem {
  name: string;
  count: number;
}

interface Props {
  summary: ErpSummary;
  trendData: TrendPoint[];
  warehouseDist: WarehouseDistItem[];
}

const PIE_COLORS = ['#1677ff', '#52c41a', '#faad14', '#722ed1', '#eb2f96', '#13c2c2', '#fa8c16'];
const BAR_COLORS = ['#1677ff', '#52c41a', '#13c2c2', '#fa8c16'];

const toYuan = (fen: number) => Math.round(fen || 0) / 100;

export const ChartsSection: React.FC<Props> = ({ summary, trendData, warehouseDist }) => {
  const overviewBars = [
    { name: '采购入库', amount: toYuan(summary.purchaseInTotalPrice) },
    { name: '销售出库', amount: toYuan(summary.saleOutTotalPrice) },
    { name: '累计收款', amount: toYuan(summary.receiptTotalPrice) },
    { name: '累计付款', amount: toYuan(summary.paymentTotalPrice) },
  ];

  return (
    <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
      <Col xs={24} lg={14}>
        <Card title="近期采销金额趋势（已审核单据，元）" size="small">
          {trendData.length > 0 ? (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(val, name) => [`¥${Number(val ?? 0).toFixed(2)}`, name]} />
                  <Legend />
                  <Area type="monotone" dataKey="purchaseYuan" name="采购入库(元)" stroke="#1677ff" fill="#1677ff" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="saleYuan" name="销售出库(元)" stroke="#52c41a" fill="#52c41a" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Empty description="暂无已审核采销趋势数据" />
            </div>
          )}
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <Card title="采销与收付款汇总对比（元）" size="small">
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overviewBars} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(val) => [`¥${Number(val ?? 0).toFixed(2)}`, '汇总金额']} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={44}>
                  {overviewBars.map((_, i) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <Card title="各仓库库存占比" size="small">
          {warehouseDist.length > 0 ? (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={warehouseDist} dataKey="count" nameKey="name" cx="50%" cy="46%" outerRadius={85} label>
                    {warehouseDist.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => [`${Number(val ?? 0)} 件`, '库存数量']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Empty description="暂无仓库库存分布数据" />
            </div>
          )}
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card title="各仓库库存数量对比" size="small">
          {warehouseDist.length > 0 ? (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={warehouseDist} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(val) => [`${Number(val ?? 0)} 件`, '库存数量']} />
                  <Bar dataKey="count" name="库存数量" fill="#722ed1" radius={[4, 4, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Empty description="暂无仓库库存数据" />
            </div>
          )}
        </Card>
      </Col>
    </Row>
  );
};
