'use client';

import React from 'react';
import { Descriptions, Drawer, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { formatYuan, ORDER_STATUS_META, type ErpOrderItem, type ErpTradeOrder } from './shared';

interface Props {
  order: ErpTradeOrder | null;
  typeLabel: string;
  partnerLabel: string;
  partnerMap: Record<number, string>;
  accountMap: Record<number, string>;
  productMap: Record<number, string>;
  warehouseMap: Record<number, string>;
  onClose: () => void;
}

/** 采购/销售单据详情抽屉 */
export default function OrderDetailDrawer({ order, typeLabel, partnerLabel, partnerMap, accountMap, productMap, warehouseMap, onClose }: Props) {
  const statusMeta = order ? ORDER_STATUS_META[order.status] : undefined;
  return (
    <Drawer title={`${typeLabel}详情`} open={!!order} width={760} onClose={onClose}>
      {order && (
        <>
          <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="单据编号">{order.no}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={statusMeta?.color}>{statusMeta?.label ?? order.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label={partnerLabel}>{order.partnerId ? partnerMap[order.partnerId] ?? `#${order.partnerId}` : '-'}</Descriptions.Item>
            <Descriptions.Item label="结算账户">{order.accountId ? accountMap[order.accountId] ?? `#${order.accountId}` : '-'}</Descriptions.Item>
            <Descriptions.Item label="单据日期">{dayjs(order.orderTime).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
            <Descriptions.Item label="总数量">{order.totalCount}</Descriptions.Item>
            <Descriptions.Item label="其它费用">{formatYuan(order.otherPrice)}</Descriptions.Item>
            <Descriptions.Item label="总金额">{formatYuan(order.totalPrice)}</Descriptions.Item>
            <Descriptions.Item label="创建时间" span={2}>{dayjs(order.createdAt).format('YYYY-MM-DD HH:mm:ss')}</Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>{order.remark || '-'}</Descriptions.Item>
          </Descriptions>
          <Table<ErpOrderItem>
            rowKey={(_, i) => String(i)} size="small" pagination={false} dataSource={order.items ?? []}
            columns={[
              { title: '产品', dataIndex: 'productId', render: (v) => productMap[v] ?? `#${v}` },
              { title: '仓库', dataIndex: 'warehouseId', render: (v) => warehouseMap[v] ?? `#${v}` },
              { title: '数量', dataIndex: 'count', width: 70 },
              { title: '单价', dataIndex: 'productPrice', render: (v) => formatYuan(v) },
              { title: '金额', dataIndex: 'totalPrice', render: (v) => formatYuan(v) },
              { title: '备注', dataIndex: 'remark', render: (v) => v || '-' },
            ]}
          />
        </>
      )}
    </Drawer>
  );
}
