'use client';

import React, { useMemo } from 'react';
import { Alert, Card, Col, Empty, Row, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  FmsFinancialStatements,
  FmsTrialBalanceResult,
  formatFen,
} from '../account/types';

interface Props {
  statements: FmsFinancialStatements | null;
  trialBalance: FmsTrialBalanceResult | null;
  loading: boolean;
}

interface StatementLine {
  key: string;
  item: string;
  formula: string;
  amount: number;
  highlight?: boolean;
}

export const StatementsTab: React.FC<Props> = ({ statements, trialBalance, loading }) => {
  const bsLines = useMemo<StatementLine[]>(() => {
    if (!statements) return [];
    const bs = statements.balanceSheet;
    const rightTotal = bs.totalLiabilities + bs.totalEquity + bs.undistributedProfit;
    return [
      { key: 'assets', item: '资产总计', formula: '资产类科目期末余额合计', amount: bs.totalAssets, highlight: true },
      { key: 'liabilities', item: '负债总计', formula: '负债类科目期末余额合计', amount: bs.totalLiabilities },
      { key: 'equity', item: '所有者权益（不含本期损益）', formula: '权益类科目期末余额合计', amount: bs.totalEquity },
      { key: 'undistributed', item: '未分配利润（本期净损益）', formula: '损益类贷方发生额 - 借方发生额', amount: bs.undistributedProfit },
      { key: 'rightTotal', item: '负债及所有者权益总计', formula: '负债 + 权益 + 未分配利润', amount: rightTotal, highlight: true },
    ];
  }, [statements]);

  const isLines = useMemo<StatementLine[]>(() => {
    if (!statements) return [];
    const inc = statements.incomeStatement;
    return [
      { key: 'income', item: '一、营业收入（损益贷方）', formula: '损益类科目本期贷方发生额', amount: inc.operatingIncome },
      { key: 'cost', item: '二、减：营业成本及期间费用（损益借方）', formula: '损益类科目本期借方发生额', amount: inc.operatingCostAndExpense },
      { key: 'netProfit', item: '三、净利润', formula: '营业收入 - 营业成本及费用', amount: inc.netProfit, highlight: true },
    ];
  }, [statements]);

  const profitSubjects = useMemo(() => {
    return (trialBalance?.rows || []).filter(
      (r) => r.category === 5 && (r.periodDebit !== 0 || r.periodCredit !== 0),
    );
  }, [trialBalance]);

  if (!statements) {
    return <Empty description="暂无财务报表数据" />;
  }

  const bs = statements.balanceSheet;
  const rightSide = bs.totalLiabilities + bs.totalEquity + bs.undistributedProfit;
  const bsDiff = bs.totalAssets - rightSide;

  const lineColumns: ColumnsType<StatementLine> = [
    {
      title: '报表项目',
      dataIndex: 'item',
      key: 'item',
      render: (val: string, record) => (
        <Typography.Text strong={record.highlight}>{val}</Typography.Text>
      ),
    },
    {
      title: '取数口径',
      dataIndex: 'formula',
      key: 'formula',
      render: (val: string) => <Typography.Text type="secondary">{val}</Typography.Text>,
    },
    {
      title: '金额（元）',
      dataIndex: 'amount',
      key: 'amount',
      width: 160,
      align: 'right',
      render: (val: number, record) => (
        <Typography.Text strong={record.highlight} type={val < 0 ? 'danger' : undefined}>
          {formatFen(val)}
        </Typography.Text>
      ),
    },
  ];

  return (
    <>
      <Alert
        type={bs.balanced ? 'success' : 'error'}
        showIcon
        style={{ marginBottom: 16 }}
        message={
          <Space size="large" wrap>
            <span>报表期间：<strong>{statements.period === 'ALL' ? '全部期间' : statements.period}</strong></span>
            <span>会计恒等式校验：资产总计（{formatFen(bs.totalAssets)}）= 负债及权益总计（{formatFen(rightSide)}）</span>
            <Tag color={bs.balanced ? 'success' : 'error'}>
              {bs.balanced ? '资产负债表平衡' : `不平衡，差额 ${formatFen(bsDiff)}`}
            </Tag>
          </Space>
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card size="small" title="资产负债表（汇总）">
            <Table<StatementLine>
              rowKey="key"
              size="small"
              loading={loading}
              columns={lineColumns}
              dataSource={bsLines}
              pagination={false}
            />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card size="small" title="利润表（汇总）">
            <Table<StatementLine>
              rowKey="key"
              size="small"
              loading={loading}
              columns={lineColumns}
              dataSource={isLines}
              pagination={false}
            />
          </Card>
        </Col>
      </Row>

      {profitSubjects.length > 0 && (
        <Card size="small" title="损益类科目发生额明细" style={{ marginTop: 16 }}>
          <Table
            rowKey="subjectId"
            size="small"
            pagination={false}
            dataSource={profitSubjects}
            columns={[
              { title: '科目编码', dataIndex: 'code', width: 120 },
              { title: '科目名称', dataIndex: 'name' },
              { title: '本期借方（成本费用）', dataIndex: 'periodDebit', align: 'right', render: (v: number) => formatFen(v) },
              { title: '本期贷方（收入利得）', dataIndex: 'periodCredit', align: 'right', render: (v: number) => formatFen(v) },
            ]}
          />
        </Card>
      )}
    </>
  );
};
