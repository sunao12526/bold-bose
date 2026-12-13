'use client';

export const dynamic = "force-dynamic";

import React from 'react';
import { Card, Tabs, Typography } from 'antd';
import PartnerTab from '../purchase/components/PartnerTab';
import TradeOrderTab from '../purchase/components/TradeOrderTab';

/** ERP 销售管理：客户 / 销售订单 / 销售出库 / 销售退货 */
export default function ErpSalePage() {
  return (
    <Card variant="borderless">
      <Typography.Title level={4} style={{ marginTop: 0 }}>销售管理</Typography.Title>
      <Tabs
        items={[
          { key: 'customer', label: '客户管理', children: <PartnerTab kind="customer" label="客户" /> },
          {
            key: 'order', label: '销售订单',
            children: <TradeOrderTab type="SALE_ORDER" typeLabel="销售订单" partnerKind="customer" partnerLabel="客户" />,
          },
          {
            key: 'out', label: '销售出库单',
            children: <TradeOrderTab type="SALE_OUT" typeLabel="销售出库单" partnerKind="customer" partnerLabel="客户" />,
          },
          {
            key: 'return', label: '销售退货单',
            children: <TradeOrderTab type="SALE_RETURN" typeLabel="销售退货单" partnerKind="customer" partnerLabel="客户" />,
          },
        ]}
      />
    </Card>
  );
}
