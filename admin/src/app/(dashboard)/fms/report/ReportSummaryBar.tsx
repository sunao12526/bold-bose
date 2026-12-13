'use client';

import React from 'react';
import { Card, Col, Row, Statistic, Tag } from 'antd';
import {
  FmsAccountSet,
  FmsFinancialStatements,
  FmsTrialBalanceResult,
  formatFen,
} from '../account/types';

interface Props {
  accountSet?: FmsAccountSet;
  trialBalance: FmsTrialBalanceResult | null;
  statements: FmsFinancialStatements | null;
}

export const ReportSummaryBar: React.FC<Props> = ({ accountSet, trialBalance, statements }) => {
  const totalAssets = statements?.balanceSheet.totalAssets ?? 0;
  const netProfit = statements?.incomeStatement.netProfit ?? 0;
  const periodDebit = trialBalance?.totalPeriodDebit ?? 0;
  const balanced = Boolean(trialBalance?.balanced && statements?.balanceSheet.balanced);

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small">
          <Statistic
            title="当前活跃会计期间"
            value={accountSet?.currentPeriod || '-'}
            suffix={
              accountSet ? (
                <Tag color="gold" style={{ marginLeft: 8 }}>
                  {accountSet.baseCurrency}
                </Tag>
              ) : null
            }
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small">
          <Statistic
            title="资产总计（元）"
            value={formatFen(totalAssets, false)}
            prefix="¥"
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small">
          <Statistic
            title="本期净利润（元）"
            value={formatFen(netProfit, false)}
            prefix="¥"
            valueStyle={{ color: netProfit >= 0 ? '#3f8600' : '#cf1322' }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card size="small">
          <Statistic
            title="本期发生额 / 试算校验"
            value={formatFen(periodDebit, false)}
            prefix="¥"
            suffix={
              <Tag color={balanced ? 'success' : 'error'} style={{ marginLeft: 8 }}>
                {balanced ? '账表平衡' : '存在差额'}
              </Tag>
            }
          />
        </Card>
      </Col>
    </Row>
  );
};
