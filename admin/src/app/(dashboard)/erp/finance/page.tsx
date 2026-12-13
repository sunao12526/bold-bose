'use client';

export const dynamic = "force-dynamic";

import React from 'react';
import { Card, Tabs, Typography } from 'antd';
import AccountTab from './components/AccountTab';
import FinanceOrderTab from './components/FinanceOrderTab';

/** ERP 财务收付款：结算账户 / 收款单 / 付款单 */
export default function ErpFinancePage() {
  return (
    <Card variant="borderless">
      <Typography.Title level={4} style={{ marginTop: 0 }}>财务收付款</Typography.Title>
      <Tabs
        items={[
          { key: 'account', label: '结算账户', children: <AccountTab /> },
          {
            key: 'receipt',
            label: '收款单',
            children: (
              <FinanceOrderTab
                type="RECEIPT"
                typeLabel="收款单"
                partnerKind="customer"
                partnerLabel="客户"
              />
            ),
          },
          {
            key: 'payment',
            label: '付款单',
            children: (
              <FinanceOrderTab
                type="PAYMENT"
                typeLabel="付款单"
                partnerKind="supplier"
                partnerLabel="供应商"
              />
            ),
          },
        ]}
      />
    </Card>
  );
}
