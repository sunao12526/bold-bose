'use client';

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Progress,
  Row,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
} from 'antd';
import {
  BarChartOutlined,
  DollarOutlined,
  ReloadOutlined,
  RollbackOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  TrophyOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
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
import dayjs, { Dayjs } from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface TradeSummary {
  totalOrderCount: number;
  paidOrderCount: number;
  totalPayPrice: number; // 分
  refundOrderCount: number;
  totalRefundPrice: number; // 分
  statusCounts: Record<string, number>;
}

interface MemberSummary {
  totalMemberCount: number;
  todayNewMemberCount: number;
  totalPoints: number;
  totalBalance: number; // 分
}

interface TopSalesSpu {
  id: number;
  name: string;
  salesCount: number;
  minPrice: number; // 分
  totalStock: number;
}

interface ProductSummary {
  totalSpuCount: number;
  activeSpuCount: number;
  topSalesSpus: TopSalesSpu[];
}

interface RecentOrderItem {
  id: number;
  status: string;
  payPrice: number; // 分
  createdAt: string;
}

const ORDER_STATUS_META: Record<string, { label: string; color: string }> = {
  UNPAID: { label: '待付款', color: '#faad14' },
  UNDELIVERED: { label: '待发货', color: '#1677ff' },
  DELIVERED: { label: '已发货', color: '#13c2c2' },
  COMPLETED: { label: '已完成', color: '#52c41a' },
  CANCELLED: { label: '已取消', color: '#ff4d4f' },
};

const PAID_STATUSES = new Set(['UNDELIVERED', 'DELIVERED', 'COMPLETED']);

export default function MallStatisticsPage() {
  const { message } = App.useApp();

  const [loading, setLoading] = useState(false);
  const [tradeSummary, setTradeSummary] = useState<TradeSummary>({
    totalOrderCount: 0,
    paidOrderCount: 0,
    totalPayPrice: 0,
    refundOrderCount: 0,
    totalRefundPrice: 0,
    statusCounts: {},
  });
  const [memberSummary, setMemberSummary] = useState<MemberSummary>({
    totalMemberCount: 0,
    todayNewMemberCount: 0,
    totalPoints: 0,
    totalBalance: 0,
  });
  const [productSummary, setProductSummary] = useState<ProductSummary>({
    totalSpuCount: 0,
    activeSpuCount: 0,
    topSalesSpus: [],
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrderItem[]>([]);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([
    dayjs().subtract(13, 'day').startOf('day'),
    dayjs().endOf('day'),
  ]);

  const fetchStatistics = useCallback(async () => {
    setLoading(true);
    try {
      const [tradeRes, memberRes, productRes, ordersRes] = await Promise.allSettled([
        axiosInstance.get('/mall/statistics/trade-summary'),
        axiosInstance.get('/mall/statistics/member-summary'),
        axiosInstance.get('/mall/statistics/product-summary'),
        axiosInstance.get('/mall/order', { params: { page: 1, pageSize: 100 } }),
      ]);

      if (tradeRes.status === 'fulfilled' && tradeRes.value.data) {
        setTradeSummary(tradeRes.value.data);
      } else if (tradeRes.status === 'rejected') {
        message.error(tradeRes.reason?.message || '获取交易统计汇总失败');
      }

      if (memberRes.status === 'fulfilled' && memberRes.value.data) {
        setMemberSummary(memberRes.value.data);
      }

      if (productRes.status === 'fulfilled' && productRes.value.data) {
        setProductSummary(productRes.value.data);
      }

      if (ordersRes.status === 'fulfilled') {
        const raw = ordersRes.value.data;
        const items = Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw)
            ? raw
            : [];
        setRecentOrders(items);
      }
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    fetchStatistics();
  }, [fetchStatistics]);

  // 订单状态分布图表数据
  const statusPieData = useMemo(() => {
    return Object.entries(tradeSummary.statusCounts || {})
      .filter(([, count]) => count > 0)
      .map(([status, count]) => ({
        status,
        name: ORDER_STATUS_META[status]?.label || status,
        value: count,
        color: ORDER_STATUS_META[status]?.color || '#8c8c8c',
      }));
  }, [tradeSummary.statusCounts]);

  // 按所选日期范围聚合订单趋势数据（元与单数）
  const trendData = useMemo(() => {
    const [start, end] = dateRange;
    const daysDiff = Math.min(60, Math.max(0, end.startOf('day').diff(start.startOf('day'), 'day')));
    const bucketMap = new Map<
      string,
      { date: string; orderCount: number; paidCount: number; payAmountYuan: number }
    >();

    for (let i = 0; i <= daysDiff; i++) {
      const d = start.startOf('day').add(i, 'day').format('YYYY-MM-DD');
      bucketMap.set(d, {
        date: d.slice(5),
        orderCount: 0,
        paidCount: 0,
        payAmountYuan: 0,
      });
    }

    for (const order of recentOrders) {
      if (!order.createdAt) continue;
      const d = dayjs(order.createdAt).format('YYYY-MM-DD');
      const bucket = bucketMap.get(d);
      if (!bucket) continue;
      bucket.orderCount += 1;
      if (PAID_STATUSES.has(order.status)) {
        bucket.paidCount += 1;
        bucket.payAmountYuan = Number(
          (bucket.payAmountYuan + (Number(order.payPrice) || 0) / 100).toFixed(2),
        );
      }
    }

    return Array.from(bucketMap.values());
  }, [dateRange, recentOrders]);

  // 热销商品柱状图数据
  const topSpuChartData = useMemo(() => {
    return (productSummary.topSalesSpus || []).slice(0, 8).map((s) => ({
      name: s.name.length > 10 ? `${s.name.slice(0, 10)}...` : s.name,
      fullName: s.name,
      salesCount: s.salesCount,
      totalStock: s.totalStock,
    }));
  }, [productSummary.topSalesSpus]);

  const payRate =
    tradeSummary.totalOrderCount > 0
      ? Number(((tradeSummary.paidOrderCount / tradeSummary.totalOrderCount) * 100).toFixed(1))
      : 0;
  const netTradeYuan = (tradeSummary.totalPayPrice - tradeSummary.totalRefundPrice) / 100;
  const spuActiveRate =
    productSummary.totalSpuCount > 0
      ? Math.round((productSummary.activeSpuCount / productSummary.totalSpuCount) * 100)
      : 0;

  const topSpuColumns: ColumnsType<TopSalesSpu> = [
    {
      title: '排名',
      key: 'rank',
      width: 75,
      render: (_, __, idx) => {
        const color = idx === 0 ? 'gold' : idx === 1 ? 'geekblue' : idx === 2 ? 'orange' : 'default';
        return <Tag color={color}>TOP {idx + 1}</Tag>;
      },
    },
    { title: '商品 ID', dataIndex: 'id', width: 90 },
    {
      title: '商品名称',
      dataIndex: 'name',
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: '累计销量',
      dataIndex: 'salesCount',
      width: 120,
      sorter: (a, b) => a.salesCount - b.salesCount,
      render: (val: number) => <strong style={{ color: '#1677ff' }}>{val} 件</strong>,
    },
    {
      title: '最低售价',
      dataIndex: 'minPrice',
      width: 120,
      render: (cents: number) => `¥${((cents || 0) / 100).toFixed(2)}`,
    },
    {
      title: '当前库存',
      dataIndex: 'totalStock',
      width: 110,
      render: (stock: number) => (
        <Tag color={stock <= 10 ? 'red' : stock <= 50 ? 'orange' : 'green'}>{stock}</Tag>
      ),
    },
    {
      title: '估算成交额',
      key: 'gmv',
      width: 140,
      render: (_, record) => (
        <span style={{ color: '#cf1322', fontWeight: 500 }}>
          ¥{(((record.minPrice || 0) * (record.salesCount || 0)) / 100).toFixed(2)}
        </span>
      ),
    },
  ];

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div
        style={{
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            <BarChartOutlined style={{ marginRight: 8, color: '#1677ff' }} />
            商城交易数据统计
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            汇总商城交易 GMV、退款净额、会员资产规模、商品动销排行与近期成交趋势。
          </p>
        </div>
        <Space wrap>
          <DatePicker.RangePicker
            value={dateRange}
            allowClear={false}
            onChange={(vals) => {
              if (vals && vals[0] && vals[1]) {
                setDateRange([vals[0], vals[1]]);
              }
            }}
          />
          <Button icon={<ReloadOutlined />} onClick={fetchStatistics} loading={loading}>
            刷新数据
          </Button>
        </Space>
      </div>

      <Spin spinning={loading}>
        {/* 第一行：交易指标卡片 */}
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="累计成交金额 (GMV)"
                value={tradeSummary.totalPayPrice / 100}
                precision={2}
                prefix={<DollarOutlined style={{ color: '#cf1322' }} />}
                suffix="元"
                valueStyle={{ color: '#cf1322', fontWeight: 600 }}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>
                净成交额：¥{netTradeYuan.toFixed(2)}
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="已支付订单 / 总订单"
                value={tradeSummary.paidOrderCount}
                suffix={`/ ${tradeSummary.totalOrderCount}`}
                prefix={<ShoppingCartOutlined style={{ color: '#1677ff' }} />}
                valueStyle={{ color: '#1677ff', fontWeight: 600 }}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>
                订单支付率：{payRate}%
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="累计退款金额"
                value={tradeSummary.totalRefundPrice / 100}
                precision={2}
                prefix={<RollbackOutlined style={{ color: '#fa8c16' }} />}
                suffix="元"
                valueStyle={{ color: '#fa8c16', fontWeight: 600 }}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>
                已同意退款订单：{tradeSummary.refundOrderCount} 笔
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="在售商品 / 商品总数"
                value={productSummary.activeSpuCount}
                suffix={`/ ${productSummary.totalSpuCount}`}
                prefix={<ShopOutlined style={{ color: '#52c41a' }} />}
                valueStyle={{ color: '#52c41a', fontWeight: 600 }}
              />
              <Progress percent={spuActiveRate} size="small" style={{ marginTop: 6 }} />
            </Card>
          </Col>
        </Row>

        {/* 第二行：会员指标卡片 */}
        <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="累计注册会员"
                value={memberSummary.totalMemberCount}
                prefix={<TeamOutlined style={{ color: '#722ed1' }} />}
                suffix="人"
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="今日新增会员"
                value={memberSummary.todayNewMemberCount}
                prefix={<TeamOutlined style={{ color: '#13c2c2' }} />}
                suffix="人"
                valueStyle={{ color: '#13c2c2' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="会员总余额"
                value={memberSummary.totalBalance / 100}
                precision={2}
                prefix={<WalletOutlined style={{ color: '#1677ff' }} />}
                suffix="元"
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card variant="borderless" hoverable>
              <Statistic
                title="会员累计总积分"
                value={memberSummary.totalPoints}
                prefix={<TrophyOutlined style={{ color: '#faad14' }} />}
              />
            </Card>
          </Col>
        </Row>

        {/* 图表区：趋势图 + 订单状态饼图 */}
        <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
          <Col xs={24} lg={15}>
            <Card
              variant="borderless"
              title="所选周期交易趋势（基于近期订单实时聚合）"
              style={{ borderRadius: 8 }}
            >
              <div style={{ width: '100%', height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip
                      formatter={(value, name) => {
                        const num = Number(value ?? 0);
                        if (name === '实付成交额(元)') return [`¥${num.toFixed(2)}`, name];
                        return [`${num} 单`, name];
                      }}
                    />
                    <Legend />
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="payAmountYuan"
                      name="实付成交额(元)"
                      stroke="#1677ff"
                      fill="#91caff"
                      fillOpacity={0.35}
                    />
                    <Area
                      yAxisId="right"
                      type="monotone"
                      dataKey="orderCount"
                      name="总订单数"
                      stroke="#52c41a"
                      fill="#b7eb8f"
                      fillOpacity={0.25}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>

          <Col xs={24} lg={9}>
            <Card
              variant="borderless"
              title="订单状态分布"
              style={{ borderRadius: 8 }}
            >
              {statusPieData.length > 0 ? (
                <div style={{ width: '100%', height: 320 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={55}
                        outerRadius={95}
                        paddingAngle={3}
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {statusPieData.map((entry) => (
                          <Cell key={entry.status} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => [`${Number(val ?? 0)} 笔`, '订单数']} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Empty description="暂无订单分布数据" />
                </div>
              )}
            </Card>
          </Col>
        </Row>

        {/* 热销商品排行图表与明细表 */}
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={10}>
            <Card
              variant="borderless"
              title="热销商品销量排行图表"
              style={{ borderRadius: 8 }}
            >
              {topSpuChartData.length > 0 ? (
                <div style={{ width: '100%', height: 360 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={topSpuChartData}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={110} />
                      <Tooltip
                        formatter={(val) => [`${Number(val ?? 0)} 件`, '累计销量']}
                      />
                      <Bar dataKey="salesCount" name="累计销量" fill="#1677ff" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ height: 360, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Empty description="暂无热销商品数据" />
                </div>
              )}
            </Card>
          </Col>

          <Col xs={24} lg={14}>
            <Card
              variant="borderless"
              title="热销商品 TOP 10 排行明细"
              style={{ borderRadius: 8 }}
            >
              <Table
                rowKey="id"
                columns={topSpuColumns}
                dataSource={productSummary.topSalesSpus || []}
                pagination={false}
                size="middle"
              />
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
}
