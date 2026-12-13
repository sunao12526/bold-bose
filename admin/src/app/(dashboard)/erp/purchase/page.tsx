'use client';

export const dynamic = "force-dynamic";

import React from 'react';
import { Card, Tabs, Typography } from 'antd';
import PartnerTab from './components/PartnerTab';
import TradeOrderTab from './components/TradeOrderTab';

/** ERP 采购管理：供应商 / 采购订单 / 采购入库 / 采购退货 */
export default function ErpPurchasePage() {
  return (
    <Card variant="borderless">
      <Typography.Title level={4} style={{ marginTop: 0 }}>采购管理</Typography.Title>
      <Tabs
        items={[
          { key: 'supplier', label: '供应商管理', children: <PartnerTab kind="supplier" label="供应商" /> },
          {
            key: 'order', label: '采购订单',
            children: <TradeOrderTab type="PURCHASE_ORDER" typeLabel="采购订单" partnerKind="supplier" partnerLabel="供应商" />,
          },
          {
            key: 'in', label: '采购入库单',
            children: <TradeOrderTab type="PURCHASE_IN" typeLabel="采购入库单" partnerKind="supplier" partnerLabel="供应商" />,
          },
          {
            key: 'return', label: '采购退货单',
            children: <TradeOrderTab type="PURCHASE_RETURN" typeLabel="采购退货单" partnerKind="supplier" partnerLabel="供应商" />,
          },
        ]}
      />
    </Card>
  );
}
