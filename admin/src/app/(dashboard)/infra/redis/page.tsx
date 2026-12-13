'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Input,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ApiOutlined,
  ClockCircleOutlined,
  CloudServerOutlined,
  DatabaseOutlined,
  DashboardOutlined,
  ReloadOutlined,
  SearchOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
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
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface RedisInfoResult {
  mode: 'redis' | 'memory';
  status: string;
  dbSize?: number;
  info?: Record<string, string>;
}

interface SamplePoint {
  time: string;
  dbSize: number;
  qps: number;
  clients: number;
  memoryMb: number;
}

interface KeyspaceRow {
  db: string;
  keys: number;
  expires: number;
  avgTtl: number;
  raw: string;
}

interface CommandStatItem {
  command: string;
  calls: number;
  usecPerCall: number;
}

const PIE_COLORS = ['#52c41a', '#ff4d4f'];

function toNumber(val?: string): number {
  if (!val) return 0;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : 0;
}

function bytesToMb(val?: string): number {
  return Number((toNumber(val) / (1024 * 1024)).toFixed(2));
}

function formatUptime(seconds?: string): string {
  const s = toNumber(seconds);
  if (s <= 0) return '-';
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${mins} 分钟`;
  return `${mins} 分钟 ${s % 60} 秒`;
}

export default function RedisMonitorPage() {
  const [loading, setLoading] = useState(false);
  const [monitor, setMonitor] = useState<RedisInfoResult | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('-');
  const [refreshInterval, setRefreshInterval] = useState<number>(10000);
  const [history, setHistory] = useState<SamplePoint[]>([]);
  const [infoSearch, setInfoSearch] = useState('');

  const fetchMonitorInfo = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await axiosInstance.get<RedisInfoResult>('/infra/redis/get-monitor-info');
      const data = res.data;
      setMonitor(data);
      const nowLabel = dayjs().format('HH:mm:ss');
      setLastUpdated(dayjs().format('YYYY-MM-DD HH:mm:ss'));

      const info = data?.info || {};
      const point: SamplePoint = {
        time: nowLabel,
        dbSize: data?.dbSize ?? 0,
        qps: toNumber(info.instantaneous_ops_per_sec),
        clients: toNumber(info.connected_clients),
        memoryMb: bytesToMb(info.used_memory),
      };
      setHistory((prev) => [...prev.slice(-19), point]);
    } catch (err: any) {
      if (!silent) {
        message.error(err?.message || '获取 Redis 监控信息失败');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMonitorInfo(false);
  }, [fetchMonitorInfo]);

  useEffect(() => {
    if (refreshInterval <= 0) return;
    const timer = setInterval(() => {
      fetchMonitorInfo(true);
    }, refreshInterval);
    return () => clearInterval(timer);
  }, [refreshInterval, fetchMonitorInfo]);

  const info = useMemo(() => monitor?.info || {}, [monitor]);
  const isRedisMode = monitor?.mode === 'redis';

  // 命中率统计
  const hitStats = useMemo(() => {
    const hits = toNumber(info.keyspace_hits);
    const misses = toNumber(info.keyspace_misses);
    const total = hits + misses;
    const rate = total > 0 ? Number(((hits / total) * 100).toFixed(2)) : 0;
    return {
      hits,
      misses,
      total,
      rate,
      pieData: [
        { name: '缓存命中', value: hits },
        { name: '缓存未命中', value: misses },
      ],
    };
  }, [info]);

  // 内存对比数据
  const memoryChartData = useMemo(() => {
    if (!isRedisMode) return [];
    return [
      { name: '已用内存', mb: bytesToMb(info.used_memory) },
      { name: 'RSS 内存', mb: bytesToMb(info.used_memory_rss) },
      { name: '内存峰值', mb: bytesToMb(info.used_memory_peak) },
      { name: '数据集内存', mb: bytesToMb(info.used_memory_dataset) },
      { name: 'Lua 内存', mb: bytesToMb(info.used_memory_lua) },
    ];
  }, [info, isRedisMode]);

  // 命令统计（若 Redis INFO 包含 cmdstat_*）或核心事件统计
  const commandStats = useMemo<CommandStatItem[]>(() => {
    const items: CommandStatItem[] = [];
    for (const [k, v] of Object.entries(info)) {
      if (!k.startsWith('cmdstat_')) continue;
      const callsMatch = v.match(/calls=(\d+)/);
      const avgMatch = v.match(/usec_per_call=([\d.]+)/);
      items.push({
        command: k.replace(/^cmdstat_/, '').toUpperCase(),
        calls: callsMatch ? Number(callsMatch[1]) : 0,
        usecPerCall: avgMatch ? Number(avgMatch[1]) : 0,
      });
    }
    return items.sort((a, b) => b.calls - a.calls).slice(0, 12);
  }, [info]);

  const keyEventStats = useMemo(() => {
    if (!isRedisMode) return [];
    return [
      { metric: '命中次数', count: toNumber(info.keyspace_hits) },
      { metric: '未命中次数', count: toNumber(info.keyspace_misses) },
      { metric: '过期清理 Key', count: toNumber(info.expired_keys) },
      { metric: '内存淘汰 Key', count: toNumber(info.evicted_keys) },
    ];
  }, [info, isRedisMode]);

  // Keyspace 数据库分布
  const keyspaceRows = useMemo<KeyspaceRow[]>(() => {
    const rows: KeyspaceRow[] = [];
    for (const [k, v] of Object.entries(info)) {
      if (!/^db\d+$/.test(k)) continue;
      const keysMatch = v.match(/keys=(\d+)/);
      const expiresMatch = v.match(/expires=(\d+)/);
      const ttlMatch = v.match(/avg_ttl=(\d+)/);
      rows.push({
        db: k,
        keys: keysMatch ? Number(keysMatch[1]) : 0,
        expires: expiresMatch ? Number(expiresMatch[1]) : 0,
        avgTtl: ttlMatch ? Number(ttlMatch[1]) : 0,
        raw: v,
      });
    }
    return rows.sort((a, b) => Number(a.db.slice(2)) - Number(b.db.slice(2)));
  }, [info]);

  // 原始 INFO 键值检索表
  const rawInfoRows = useMemo(() => {
    const kw = infoSearch.trim().toLowerCase();
    return Object.entries(info)
      .filter(
        ([k, v]) =>
          !kw || k.toLowerCase().includes(kw) || String(v).toLowerCase().includes(kw),
      )
      .map(([key, value]) => ({ key, value }));
  }, [info, infoSearch]);

  const keyspaceColumns: ColumnsType<KeyspaceRow> = [
    {
      title: '数据库',
      dataIndex: 'db',
      width: 120,
      render: (db: string) => <Tag color="blue">{db}</Tag>,
    },
    { title: 'Key 数量', dataIndex: 'keys', width: 140 },
    { title: '设置过期时间 Key 数', dataIndex: 'expires', width: 180 },
    {
      title: '平均 TTL (ms)',
      dataIndex: 'avgTtl',
      width: 160,
      render: (val: number) => (val > 0 ? val.toLocaleString() : '-'),
    },
    {
      title: '原始统计',
      dataIndex: 'raw',
      render: (raw: string) => <Typography.Text code>{raw}</Typography.Text>,
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card style={{ marginBottom: 16 }}>
        <Row justify="space-between" align="middle" gutter={[12, 12]}>
          <Col>
            <Space size={12} wrap>
              <Typography.Title level={5} style={{ margin: 0 }}>
                <DashboardOutlined style={{ marginRight: 8 }} />
                Redis 缓存监控面板
              </Typography.Title>
              {monitor && (
                <>
                  <Tag color={isRedisMode ? 'green' : 'orange'}>
                    {isRedisMode ? 'Redis 运行模式' : '内存降级模式 (Fallback Memory)'}
                  </Tag>
                  <Badge
                    status={isRedisMode ? 'success' : 'warning'}
                    text={`状态：${monitor.status}`}
                  />
                </>
              )}
            </Space>
          </Col>
          <Col>
            <Space wrap>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                最近刷新：{lastUpdated}
              </Typography.Text>
              <Select
                size="small"
                style={{ width: 130 }}
                value={refreshInterval}
                onChange={(val) => setRefreshInterval(val)}
                options={[
                  { label: '每 5 秒刷新', value: 5000 },
                  { label: '每 10 秒刷新', value: 10000 },
                  { label: '每 30 秒刷新', value: 30000 },
                  { label: '关闭自动刷新', value: 0 },
                ]}
              />
              <Button
                type="primary"
                size="small"
                icon={<ReloadOutlined />}
                loading={loading}
                onClick={() => fetchMonitorInfo(false)}
              >
                立即刷新
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {monitor && !isRedisMode && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="当前后端未检测到可用 Redis 实例，已自动启用内存降级缓存模式"
          description="内存降级模式下仅统计当前进程内存缓存的 Key 总数（dbSize）；连接外部 Redis 后将自动展示完整的内存、命中率、连接数、QPS 与 Keyspace 监控指标。"
        />
      )}

      <Spin spinning={loading && !monitor}>
        {/* 核心指标卡片 */}
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="Key 总数 (DBSize)"
                value={monitor?.dbSize ?? 0}
                prefix={<DatabaseOutlined />}
                valueStyle={{ color: '#1677ff' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="已用内存"
                value={isRedisMode ? info.used_memory_human || '-' : '内存降级'}
                prefix={<CloudServerOutlined />}
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="缓存命中率"
                value={isRedisMode ? hitStats.rate : 0}
                suffix="%"
                precision={2}
                valueStyle={{ color: hitStats.rate >= 80 ? '#3f8600' : '#fa8c16' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="当前连接数"
                value={isRedisMode ? toNumber(info.connected_clients) : 0}
                prefix={<ApiOutlined />}
                valueStyle={{ color: '#13c2c2' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="瞬时 QPS (ops/s)"
                value={isRedisMode ? toNumber(info.instantaneous_ops_per_sec) : 0}
                prefix={<ThunderboltOutlined />}
                valueStyle={{ color: '#eb2f96' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="累计执行命令"
                value={isRedisMode ? toNumber(info.total_commands_processed) : 0}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="Redis 版本"
                value={isRedisMode ? info.redis_version || '-' : 'Memory'}
              />
            </Card>
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Card>
              <Statistic
                title="持续运行时间"
                value={isRedisMode ? formatUptime(info.uptime_in_seconds) : '运行中'}
              />
            </Card>
          </Col>
        </Row>

        {/* 图表区域 */}
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={14}>
            <Card title="实时采样趋势（页面会话期内自动记录）">
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    {isRedisMode ? (
                      <>
                        <Area
                          type="monotone"
                          dataKey="qps"
                          name="QPS (ops/s)"
                          stroke="#1677ff"
                          fill="#1677ff"
                          fillOpacity={0.18}
                        />
                        <Area
                          type="monotone"
                          dataKey="clients"
                          name="连接数"
                          stroke="#52c41a"
                          fill="#52c41a"
                          fillOpacity={0.15}
                        />
                        <Area
                          type="monotone"
                          dataKey="memoryMb"
                          name="已用内存 (MB)"
                          stroke="#722ed1"
                          fill="#722ed1"
                          fillOpacity={0.12}
                        />
                      </>
                    ) : (
                      <Area
                        type="monotone"
                        dataKey="dbSize"
                        name="缓存 Key 总数"
                        stroke="#1677ff"
                        fill="#1677ff"
                        fillOpacity={0.2}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>

          <Col xs={24} lg={10}>
            <Card title="缓存命中分布">
              <div style={{ width: '100%', height: 280 }}>
                {isRedisMode && hitStats.total > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={hitStats.pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        label
                      >
                        {hitStats.pieData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div
                    style={{
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Empty
                      description={
                        isRedisMode ? '暂无缓存命中/未命中采样数据' : '内存降级模式不提供命中率统计'
                      }
                    />
                  </div>
                )}
              </div>
            </Card>
          </Col>
        </Row>

        {isRedisMode && (
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={24} lg={12}>
              <Card title="内存使用分布 (MB)">
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={memoryChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="mb" name="内存 (MB)" fill="#722ed1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>

            <Col xs={24} lg={12}>
              <Card title={commandStats.length > 0 ? '命令调用统计 (Top 12)' : '键空间核心事件统计'}>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    {commandStats.length > 0 ? (
                      <BarChart data={commandStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="command" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="calls" name="调用次数" fill="#1677ff" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    ) : (
                      <BarChart data={keyEventStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="metric" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" name="次数" fill="#13c2c2" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>
          </Row>
        )}

        {/* 详情信息 Tabs */}
        <Card>
          <Tabs
            defaultActiveKey="overview"
            items={[
              {
                key: 'overview',
                label: '实例基础与性能详情',
                children: isRedisMode ? (
                  <Descriptions bordered size="small" column={{ xs: 1, sm: 2, lg: 3 }}>
                    <Descriptions.Item label="Redis 版本">
                      {info.redis_version || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="运行模式">
                      {info.redis_mode || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="实例角色">
                      {info.role || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="监听端口">
                      {info.tcp_port || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="进程 PID">
                      {info.process_id || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="操作系统">
                      {info.os || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="已用内存">
                      {info.used_memory_human || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="内存峰值">
                      {info.used_memory_peak_human || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="内存碎片率">
                      {info.mem_fragmentation_ratio || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="最大内存限制">
                      {info.maxmemory_human || '不限制'}
                    </Descriptions.Item>
                    <Descriptions.Item label="AOF 持久化">
                      <Tag color={info.aof_enabled === '1' ? 'green' : 'default'}>
                        {info.aof_enabled === '1' ? '已开启' : '未开启'}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="最近 RDB 状态">
                      {info.rdb_last_bgsave_status || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="入站网络速率">
                      {info.instantaneous_input_kbps
                        ? `${info.instantaneous_input_kbps} kbps`
                        : '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="出站网络速率">
                      {info.instantaneous_output_kbps
                        ? `${info.instantaneous_output_kbps} kbps`
                        : '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="累计接收连接">
                      {info.total_connections_received || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="阻塞客户端数">
                      {info.blocked_clients || '0'}
                    </Descriptions.Item>
                    <Descriptions.Item label="系统 CPU 消耗">
                      {info.used_cpu_sys || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="用户 CPU 消耗">
                      {info.used_cpu_user || '-'}
                    </Descriptions.Item>
                  </Descriptions>
                ) : (
                  <Descriptions bordered size="small" column={2}>
                    <Descriptions.Item label="当前缓存模式">内存降级模式</Descriptions.Item>
                    <Descriptions.Item label="状态">{monitor?.status || '-'}</Descriptions.Item>
                    <Descriptions.Item label="缓存 Key 总数">
                      {monitor?.dbSize ?? 0}
                    </Descriptions.Item>
                    <Descriptions.Item label="最近刷新时间">{lastUpdated}</Descriptions.Item>
                  </Descriptions>
                ),
              },
              {
                key: 'keyspace',
                label: `Keyspace 键空间分布 (${keyspaceRows.length})`,
                children: (
                  <Space direction="vertical" style={{ width: '100%' }} size={12}>
                    <Alert
                      type="info"
                      showIcon
                      message="当前后端监控接口 (/infra/redis/get-monitor-info) 提供 DBSize 与 Keyspace 聚合统计，出于生产安全暂未开放单 Key 查看与删除接口。"
                    />
                    <Table<KeyspaceRow>
                      rowKey="db"
                      columns={keyspaceColumns}
                      dataSource={keyspaceRows}
                      pagination={false}
                      locale={{ emptyText: '暂无 Keyspace 分布数据' }}
                    />
                  </Space>
                ),
              },
              {
                key: 'raw',
                label: `原始 INFO 参数 (${Object.keys(info).length})`,
                children: (
                  <>
                    <Input
                      placeholder="输入参数名或值进行筛选，例如 memory / client / cpu"
                      prefix={<SearchOutlined />}
                      allowClear
                      value={infoSearch}
                      onChange={(e) => setInfoSearch(e.target.value)}
                      style={{ width: 340, marginBottom: 12 }}
                    />
                    <Table
                      rowKey="key"
                      size="small"
                      dataSource={rawInfoRows}
                      columns={[
                        {
                          title: '参数键',
                          dataIndex: 'key',
                          width: 280,
                          render: (k: string) => <Typography.Text code>{k}</Typography.Text>,
                        },
                        {
                          title: '参数值',
                          dataIndex: 'value',
                          ellipsis: true,
                        },
                      ]}
                      pagination={{ pageSize: 20, showSizeChanger: true }}
                    />
                  </>
                ),
              },
            ]}
          />
        </Card>
      </Spin>
    </div>
  );
}
