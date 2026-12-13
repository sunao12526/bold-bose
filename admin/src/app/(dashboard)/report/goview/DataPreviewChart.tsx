'use client';

import React, { useState } from 'react';
import { Card, Empty, Segmented, Table, Tag } from 'antd';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { GoViewChartData } from './types';

interface Props {
  data: GoViewChartData | null;
  title?: string;
}

const CHART_COLORS = ['#1677ff', '#52c41a', '#faad14', '#eb2f96', '#722ed1'];

export const DataPreviewChart: React.FC<Props> = ({ data, title = '查询结果预览' }) => {
  const [viewMode, setViewMode] = useState<'table' | 'bar' | 'line' | 'json'>('table');

  if (!data) {
    return (
      <Card size="small" title={title}>
        <Empty description="点击上方按钮执行查询后在此展示 GoView 标准格式数据（dimensions + source）" />
      </Card>
    );
  }

  const { dimensions = [], source = [] } = data;
  const xKey = dimensions[0] || '';
  const numericKeys = dimensions.slice(1).filter((k) =>
    source.some((row) => typeof row?.[k] === 'number' || (row?.[k] !== null && row?.[k] !== '' && !Number.isNaN(Number(row?.[k])))),
  );

  const chartRows = source.map((row) => {
    const next: Record<string, any> = { ...row };
    for (const nk of numericKeys) {
      next[nk] = Number(row?.[nk] ?? 0);
    }
    return next;
  });

  const columns = dimensions.map((dim) => ({
    title: dim,
    dataIndex: dim,
    key: dim,
    ellipsis: true,
    render: (val: any) => (val === null || val === undefined ? '-' : typeof val === 'object' ? JSON.stringify(val) : String(val)),
  }));

  const effectiveMode =
    (viewMode === 'bar' || viewMode === 'line') && numericKeys.length === 0
      ? 'table'
      : viewMode;

  return (
    <Card
      size="small"
      title={
        <span>
          {title} <Tag color="blue" style={{ marginLeft: 8 }}>{source.length} 行 / {dimensions.length} 维</Tag>
        </span>
      }
      extra={
        <Segmented
          size="small"
          value={effectiveMode}
          onChange={(v) => setViewMode(v as any)}
          options={[
            { label: '数据表格', value: 'table' },
            { label: '柱状图', value: 'bar', disabled: numericKeys.length === 0 },
            { label: '折线图', value: 'line', disabled: numericKeys.length === 0 },
            { label: '原始 JSON', value: 'json' },
          ]}
        />
      }
    >
      {effectiveMode === 'table' && (
        <Table
          size="small"
          rowKey={(_, i) => String(i)}
          columns={columns}
          dataSource={source}
          scroll={{ x: Math.max(600, dimensions.length * 140) }}
          pagination={{ pageSize: 10, showSizeChanger: true }}
        />
      )}
      {effectiveMode === 'bar' && numericKeys.length > 0 && (
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <BarChart data={chartRows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xKey} />
              <YAxis />
              <Tooltip />
              <Legend />
              {numericKeys.map((k, i) => (
                <Bar key={k} dataKey={k} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {effectiveMode === 'line' && numericKeys.length > 0 && (
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={chartRows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xKey} />
              <YAxis />
              <Tooltip />
              <Legend />
              {numericKeys.map((k, i) => (
                <Line key={k} type="monotone" dataKey={k} stroke={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {effectiveMode === 'json' && (
        <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, maxHeight: 360, overflow: 'auto', fontSize: 12, margin: 0 }}>
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </Card>
  );
};
