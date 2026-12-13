import dayjs from 'dayjs';

export interface WmsStatisticsSummary {
  warehouseCount: number;
  itemCount: number;
  totalInventoryQty: number;
  completedReceiptOrders: number;
  completedShipmentOrders: number;
}

export interface SimpleWarehouse {
  id: number;
  warehouseCode: string;
  warehouseName: string;
  status: 'ENABLE' | 'DISABLE';
}

export interface SimpleItem {
  id: number;
  itemCode: string;
  itemName: string;
  unit: string;
  skuCode?: string | null;
  spec?: string | null;
}

export interface WmsInventory {
  id: number;
  warehouseId: number;
  itemId: number;
  skuCode: string;
  quantity: number;
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface WmsInventoryHistory {
  id: number;
  orderId: number;
  orderNo: string;
  orderType: 'RECEIPT' | 'SHIPMENT' | 'MOVEMENT' | 'CHECK' | string;
  warehouseId: number;
  itemId: number;
  skuCode: string;
  deltaQty: number;
  afterQty: number;
  remark?: string | null;
  createdAt?: string;
}

/** 库存低水位默认预警阈值（后端无独立安全库存字段，前端提供统一可视预警参考） */
export const LOW_STOCK_THRESHOLD = 10;

export const ORDER_TYPE_MAP: Record<string, { label: string; color: string }> = {
  RECEIPT: { label: '入库单', color: 'green' },
  SHIPMENT: { label: '出库单', color: 'volcano' },
  MOVEMENT: { label: '移库单', color: 'blue' },
  CHECK: { label: '盘点单', color: 'purple' },
};

export const formatDateTime = (val?: string | null): string =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';
