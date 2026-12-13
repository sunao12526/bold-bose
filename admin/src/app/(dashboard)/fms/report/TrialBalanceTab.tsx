'use client';

import React, { useMemo, useState } from 'react';
import { Alert, Empty, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  BALANCE_DIR_OPTIONS,
  FmsTrialBalanceResult,
  FmsTrialBalanceRow,
  formatFen,
  SUBJECT_CATEGORY_OPTIONS,
} from '../account/types';

interface Props {
  data: FmsTrialBalanceResult | null;
  loading: boolean;
}

export const TrialBalanceTab: React.FC<Props> = ({ data, loading }) => {
  const [category, setCategory] = useState<number | undefined>(undefined);
  const [hideZero, setHideZero] = useState(false);

  const filteredRows = useMemo(() => {
    const rows = data?.rows || [];
    return rows.filter((r) => {
      if (category !== undefined && r.category !== category) return false;
      if (
        hideZero &&
        r.initialBalance === 0 &&
        r.periodDebit === 0 &&
        r.periodCredit === 0 &&
        r.endingBalance === 0
      ) {
        return false;
      }
      return true;
    });
  }, [data, category, hideZero]);

  if (!data) {
    return <Empty description="暂无试算平衡数据" />;
  }

  const columns: ColumnsType<FmsTrialBalanceRow> = [
    { title: '科目编码', dataIndex: 'code', key: 'code', width: 120 },
    { title: '科目名称', dataIndex: 'name', key: 'name' },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: 110,
      render: (val: number) => {
        const opt = SUBJECT_CATEGORY_OPTIONS.find((item) => item.value === val);
        return <Tag color={opt?.color || 'default'}>{opt?.label || val}</Tag>;
      },
    },
    {
      title: '方向',
      dataIndex: 'balanceDir',
      key: 'balanceDir',
      width: 80,
      render: (val: number) => {
        const opt = BALANCE_DIR_OPTIONS.find((item) => item.value === val);
        return <Tag color={opt?.color || 'default'}>{opt?.label || val}</Tag>;
      },
    },
    {
      title: '期初余额',
      dataIndex: 'initialBalance',
      key: 'initialBalance',
      width: 140,
      align: 'right',
      render: (v: number) => formatFen(v),
    },
    {
      title: '本期借方发生',
      dataIndex: 'periodDebit',
      key: 'periodDebit',
      width: 140,
      align: 'right',
      render: (v: number) => formatFen(v),
    },
    {
      title: '本期贷方发生',
      dataIndex: 'periodCredit',
      key: 'periodCredit',
      width: 140,
      align: 'right',
      render: (v: number) => formatFen(v),
    },
    {
      title: '期末余额',
      dataIndex: 'endingBalance',
      key: 'endingBalance',
      width: 150,
      align: 'right',
      render: (v: number) => <Typography.Text strong>{formatFen(v)}</Typography.Text>,
    },
  ];

  const diff = data.totalPeriodDebit - data.totalPeriodCredit;

  return (
    <>
      <Alert
        type={data.balanced ? 'success' : 'error'}
        showIcon
        style={{ marginBottom: 16 }}
        message={
          <Space size="large" wrap>
            <span>核算范围：<strong>{data.period === 'ALL' ? '全部期间' : data.period}</strong>（仅统计已过账凭证）</span>
            <span>本期借方合计：<strong>{formatFen(data.totalPeriodDebit)}</strong></span>
            <span>本期贷方合计：<strong>{formatFen(data.totalPeriodCredit)}</strong></span>
            <span>试算差额：<strong>{formatFen(diff)}</strong></span>
            <Tag color={data.balanced ? 'success' : 'error'}>
              {data.balanced ? '借贷试算平衡' : '试算不平衡'}
            </Tag>
          </Space>
        }
      />

      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <Space>
          <Select
            allowClear
            style={{ width: 150 }}
            placeholder="筛选科目分类"
            value={category}
            onChange={setCategory}
            options={SUBJECT_CATEGORY_OPTIONS.map(({ value, label }) => ({ value, label }))}
          />
          <Space size={6}>
            <Typography.Text type="secondary">隐藏零余额科目</Typography.Text>
            <Switch size="small" checked={hideZero} onChange={setHideZero} />
          </Space>
        </Space>
        <Typography.Text type="secondary">共 {filteredRows.length} 个科目</Typography.Text>
      </div>

      <Table<FmsTrialBalanceRow>
        rowKey="subjectId"
        loading={loading}
        columns={columns}
        dataSource={filteredRows}
        pagination={false}
        size="small"
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={5}>
              <Typography.Text strong>本期发生额总计（全科目）</Typography.Text>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={5} align="right">
              <Typography.Text strong>{formatFen(data.totalPeriodDebit)}</Typography.Text>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={6} align="right">
              <Typography.Text strong>{formatFen(data.totalPeriodCredit)}</Typography.Text>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={7} align="right">
              <Tag color={data.balanced ? 'success' : 'error'}>
                {data.balanced ? '已平衡' : formatFen(diff)}
              </Tag>
            </Table.Summary.Cell>
          </Table.Summary.Row>
        )}
      />
    </>
  );
};
