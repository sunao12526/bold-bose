import dayjs from 'dayjs';

export type WmsOrderType = 'RECEIPT' | 'SHIPMENT' | 'MOVEMENT' | 'CHECK';

export interface WmsOrderDetailItem {
  itemId: number;
  skuCode?: string;
  quantity: number;
  targetQuantity?: number;
  amount?: number; // 分
  remark?: string;
}

export interface WmsOrder {
  id: number;
  orderNo: string;
  orderType: WmsOrderType;
  bizType: number;
  merchantId?: number | null;
  warehouseId: number;
  toWarehouseId?: number | null;
  status: number; // 0=待执行, 1=已完成, -1=作废
  totalQty: number;
  totalAmount: number; // 分
  details: WmsOrderDetailItem[];
  remark?: string | null;
  creatorId: number;
  createdAt?: string;
  updatedAt?: string;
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

export interface SimpleMerchant {
  id: number;
  merchantCode: string;
  merchantName: string;
  merchantType: number; // 1=供应商, 2=客户, 3=承运商
}

export const ORDER_TYPE_OPTIONS: { label: string; value: WmsOrderType }[] = [
  { label: '入库单', value: 'RECEIPT' },
  { label: '出库单', value: 'SHIPMENT' },
  { label: '移库单', value: 'MOVEMENT' },
  { label: '盘点单', value: 'CHECK' },
];

export const ORDER_TYPE_MAP: Record<WmsOrderType, { label: string; color: string }> = {
  RECEIPT: { label: '入库单', color: 'green' },
  SHIPMENT: { label: '出库单', color: 'volcano' },
  MOVEMENT: { label: '移库单', color: 'blue' },
  CHECK: { label: '盘点单', color: 'purple' },
};

export const ORDER_STATUS_OPTIONS = [
  { label: '待执行', value: 0 },
  { label: '已完成', value: 1 },
  { label: '已作废', value: -1 },
];

export const ORDER_STATUS_MAP: Record<number, { label: string; color: string }> = {
  0: { label: '待执行', color: 'processing' },
  1: { label: '已完成', color: 'success' },
  [-1]: { label: '已作废', color: 'default' },
};

export const BIZ_TYPE_BY_ORDER: Record<WmsOrderType, { label: string; value: number }[]> = {
  RECEIPT: [
    { label: '采购入库', value: 1 },
    { label: '退货入库', value: 2 },
    { label: '其他入库', value: 3 },
  ],
  SHIPMENT: [
    { label: '销售出库', value: 1 },
    { label: '领料出库', value: 2 },
    { label: '其他出库', value: 3 },
  ],
  MOVEMENT: [
    { label: '常规移库调拨', value: 1 },
    { label: '补货调拨', value: 2 },
  ],
  CHECK: [
    { label: '常规库存盘点', value: 1 },
    { label: '抽样复盘', value: 2 },
  ],
};

export function getBizTypeLabel(orderType: WmsOrderType, bizType?: number): string {
  const opts = BIZ_TYPE_BY_ORDER[orderType] || [];
  return opts.find((o) => o.value === bizType)?.label || `业务类型 ${bizType ?? 1}`;
}

export const MERCHANT_TYPE_LABELS: Record<number, string> = {
  1: '供应商',
  2: '客户',
  3: '承运商',
};

export const fenToYuan = (fen?: number | null): number => Math.round(Number(fen || 0)) / 100;

export const yuanToFen = (yuan?: number | null): number => Math.round(Number(yuan || 0) * 100);

export const formatYuan = (fen?: number | null): string => `¥${fenToYuan(fen).toFixed(2)}`;

export const formatDateTime = (val?: string | null): string =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';
