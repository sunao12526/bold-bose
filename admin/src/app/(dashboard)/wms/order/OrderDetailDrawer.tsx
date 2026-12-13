'use client';

import React, { useMemo } from 'react';
import { Button, Descriptions, Drawer, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ORDER_STATUS_MAP,
  ORDER_TYPE_MAP,
  SimpleItem,
  SimpleMerchant,
  SimpleWarehouse,
  WmsOrder,
  WmsOrderDetailItem,
  formatDateTime,
  formatYuan,
  getBizTypeLabel,
} from './types';

interface Props {
  order: WmsOrder | null;
  warehouses: SimpleWarehouse[];
  items: SimpleItem[];
  merchants: SimpleMerchant[];
  actingId: number | null;
  onClose: () => void;
  onExecute: (id: number) => void;
  onVoid: (id: number) => void;
}

export const OrderDetailDrawer: React.FC<Props> = ({
  order,
  warehouses,
  items,
  merchants,
  actingId,
  onClose,
  onExecute,
  onVoid,
}) => {
  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w])), [warehouses]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const merchantMap = useMemo(() => new Map(merchants.map((m) => [m.id, m])), [merchants]);

  const whLabel = (id?: number | null) => {
    if (!id) return '-';
    const w = warehouseMap.get(id);
    return w ? `${w.warehouseName}（${w.warehouseCode}）` : `仓库 #${id}`;
  };

  const detailCols: ColumnsType<WmsOrderDetailItem> = [
    {
      title: '货品信息',
      dataIndex: 'itemId',
      render: (id: number) => {
        const it = itemMap.get(id);
        return it ? `${it.itemName}（${it.itemCode}）` : `货品 #${id}`;
      },
    },
    { title: 'SKU 编码', dataIndex: 'skuCode', width: 130, render: (v?: string) => v || '-' },
    {
      title: order?.orderType === 'CHECK' ? '盘点目标数量' : '作业数量',
      key: 'qty',
      width: 120,
      render: (_, row) => {
        const val = order?.orderType === 'CHECK' ? (row.targetQuantity ?? row.quantity) : row.quantity;
        const unit = itemMap.get(row.itemId)?.unit || '';
        return `${val}${unit ? ` ${unit}` : ''}`;
      },
    },
    { title: '金额', dataIndex: 'amount', width: 110, render: (amt?: number) => formatYuan(amt) },
    { title: '行备注', dataIndex: 'remark', ellipsis: true, render: (v?: string) => v || '-' },
  ];

  const typeInfo = order ? ORDER_TYPE_MAP[order.orderType] : null;
  const statusInfo = order ? ORDER_STATUS_MAP[order.status] : null;
  const merchant = order?.merchantId ? merchantMap.get(order.merchantId) : null;
  const details = Array.isArray(order?.details) ? order.details : [];

  return (
    <Drawer
      width={760}
      title={order ? `单据详情：${order.orderNo}` : '单据详情'}
      open={Boolean(order)}
      onClose={onClose}
      extra={
        order?.status === 0 ? (
          <Space>
            <Popconfirm title="确认执行过账？过账后将实时变动库存并生成流水，不可撤销。" onConfirm={() => onExecute(order.id)}>
              <Button type="primary" loading={actingId === order.id}>执行过账</Button>
            </Popconfirm>
            <Popconfirm title="确认作废该待执行单据？" onConfirm={() => onVoid(order.id)}>
              <Button danger loading={actingId === order.id}>作废</Button>
            </Popconfirm>
          </Space>
        ) : null
      }
    >
      {order && (
        <>
          <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="单据编号">{order.orderNo}</Descriptions.Item>
            <Descriptions.Item label="单据状态">
              {statusInfo ? <Tag color={statusInfo.color}>{statusInfo.label}</Tag> : order.status}
            </Descriptions.Item>
            <Descriptions.Item label="单据类型">
              {typeInfo ? <Tag color={typeInfo.color}>{typeInfo.label}</Tag> : order.orderType}
            </Descriptions.Item>
            <Descriptions.Item label="业务类型">{getBizTypeLabel(order.orderType, order.bizType)}</Descriptions.Item>
            <Descriptions.Item label={order.orderType === 'MOVEMENT' ? '源仓库' : '作业仓库'}>
              {whLabel(order.warehouseId)}
            </Descriptions.Item>
            <Descriptions.Item label="目标仓库">{whLabel(order.toWarehouseId)}</Descriptions.Item>
            <Descriptions.Item label="往来单位">
              {merchant ? `${merchant.merchantName}（${merchant.merchantCode}）` : order.merchantId ? `#${order.merchantId}` : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="制单人 ID">{order.creatorId}</Descriptions.Item>
            <Descriptions.Item label="合计数量">{order.totalQty}</Descriptions.Item>
            <Descriptions.Item label="合计金额">{formatYuan(order.totalAmount)}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{formatDateTime(order.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="更新时间">{formatDateTime(order.updatedAt)}</Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>{order.remark || '-'}</Descriptions.Item>
          </Descriptions>

          <Typography.Title level={5} style={{ marginBottom: 12 }}>
            单据货品明细（共 {details.length} 行）
          </Typography.Title>
          <Table
            rowKey={(_, idx) => String(idx)}
            size="small"
            columns={detailCols}
            dataSource={details}
            pagination={false}
            scroll={{ x: 640 }}
          />
        </>
      )}
    </Drawer>
  );
};
