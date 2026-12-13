'use client';

import React, { useState } from 'react';
import { Alert, Button, Card, Col, Input, InputNumber, Row, Space, Tag, Typography, message } from 'antd';
import { ApiOutlined, ConsoleSqlOutlined, LineChartOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { GoViewChartData, SQL_PRESETS } from './types';
import { DataPreviewChart } from './DataPreviewChart';

export const DataTestTab: React.FC = () => {
  const [sql, setSql] = useState(SQL_PRESETS[0].sql);
  const [orderDays, setOrderDays] = useState<number>(7);
  const [httpDays, setHttpDays] = useState<number>(30);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [resultTitle, setResultTitle] = useState('查询结果预览');
  const [resultData, setResultData] = useState<GoViewChartData | null>(null);

  const runSql = async () => {
    if (!sql.trim()) {
      message.warning('请输入只读 SELECT SQL 语句');
      return;
    }
    setLoadingKey('sql');
    try {
      const res = await axiosInstance.post<GoViewChartData>('/report/go-view/data/get-by-sql', {
        sql: sql.trim(),
      });
      setResultTitle('SQL 只读查询结果（POST /report/go-view/data/get-by-sql）');
      setResultData(res.data);
      message.success(`查询成功，返回 ${res.data?.source?.length ?? 0} 条记录`);
    } catch (err: any) {
      message.error(err?.message || 'SQL 执行失败');
    } finally {
      setLoadingKey(null);
    }
  };

  const runOrderSummary = async () => {
    setLoadingKey('order');
    try {
      const res = await axiosInstance.get<GoViewChartData>('/report/go-view/data/order-summary', {
        params: { days: orderDays || 7 },
      });
      setResultTitle(`近 ${orderDays} 天订单与会员趋势（GET /report/go-view/data/order-summary）`);
      setResultData(res.data);
      message.success('趋势数据加载成功');
    } catch (err: any) {
      message.error(err?.message || '获取订单趋势数据失败');
    } finally {
      setLoadingKey(null);
    }
  };

  const runHttpSource = async () => {
    setLoadingKey('http');
    try {
      const res = await axiosInstance.post<GoViewChartData>(
        '/report/go-view/data/get-by-http',
        {},
        { params: { days: httpDays || 30 } },
      );
      setResultTitle(`HTTP 动态数据源结果 · 近 ${httpDays} 天（POST /report/go-view/data/get-by-http）`);
      setResultData(res.data);
      message.success('HTTP 动态数据源调用成功');
    } catch (err: any) {
      message.error(err?.message || 'HTTP 数据源调用失败');
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Alert
        type="info"
        showIcon
        message="安全约束：SQL 查询接口仅允许执行单条只读 SELECT 语句（禁止注释符号、分号多语句及写操作关键字），结果自动限制最多 500 行。"
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            size="small"
            title={<span><ConsoleSqlOutlined style={{ marginRight: 6 }} />SQL 只读数据源测试</span>}
            extra={
              <Button type="primary" size="small" icon={<PlayCircleOutlined />} loading={loadingKey === 'sql'} onClick={runSql}>
                执行 SELECT
              </Button>
            }
          >
            <div style={{ marginBottom: 8 }}>
              <Typography.Text type="secondary" style={{ fontSize: 12, marginRight: 8 }}>示例模板：</Typography.Text>
              <Space wrap size={6}>
                {SQL_PRESETS.map((p) => (
                  <Tag key={p.label} color="blue" style={{ cursor: 'pointer' }} onClick={() => setSql(p.sql)}>
                    {p.label}
                  </Tag>
                ))}
              </Space>
            </div>
            <Input.TextArea
              rows={5}
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
              placeholder="SELECT id, name FROM report_go_view_projects"
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <Card size="small" title={<span><LineChartOutlined style={{ marginRight: 6 }} />订单与会员趋势（GET order-summary）</span>}>
              <Space wrap>
                <span>统计天数（1-90）：</span>
                <InputNumber min={1} max={90} value={orderDays} onChange={(v) => setOrderDays(Number(v) || 7)} style={{ width: 90 }} />
                <Button type="primary" icon={<PlayCircleOutlined />} loading={loadingKey === 'order'} onClick={runOrderSummary}>
                  查询趋势
                </Button>
              </Space>
            </Card>

            <Card size="small" title={<span><ApiOutlined style={{ marginRight: 6 }} />HTTP 动态数据源（POST get-by-http）</span>}>
              <Space wrap>
                <span>聚合天数（1-90）：</span>
                <InputNumber min={1} max={90} value={httpDays} onChange={(v) => setHttpDays(Number(v) || 30)} style={{ width: 90 }} />
                <Button type="primary" icon={<PlayCircleOutlined />} loading={loadingKey === 'http'} onClick={runHttpSource}>
                  调试 HTTP 接口
                </Button>
              </Space>
            </Card>
          </Space>
        </Col>
      </Row>

      <DataPreviewChart data={resultData} title={resultTitle} />
    </Space>
  );
};
