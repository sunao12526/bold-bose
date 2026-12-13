// ERP 仓库与库存模块公共类型与工具函数（金额单位：分）

export interface ErpWarehouse {
  id: number;
  name: string;
  address?: string | null;
  sort: number;
  remark?: string | null;
  principal?: string | null;
  warehousePrice: number; // 分
  truckagePrice: number; // 分
  status: 'ENABLE' | 'DISABLE';
  defaultStatus: boolean;
}

export interface SimpleWarehouse {
  id: number;
  name: string;
  defaultStatus: boolean;
}

export interface SimpleProduct {
  id: number;
  name: string;
  barCode: string;
  purchasePrice: number;
  salePrice: number;
}

export interface ErpStock {
  id: number;
  productId: number;
  warehouseId: number;
  count: number;
  updatedAt?: string;
}

export interface ErpStockRecord {
  id: number;
  productId: number;
  warehouseId: number;
  count: number;
  totalCount: number;
  bizType: string;
  bizId: number;
  bizNo: string;
  createdAt: string;
}

export interface OrderItem {
  productId?: number;
  warehouseId?: number;
  toWarehouseId?: number;
  count?: number;
  productPrice?: number; // 表单为元，提交为分
  totalPrice?: number;
  remark?: string;
}

export interface ErpTradeOrder {
  id: number;
  no: string;
  type: string;
  status: number; // 10 未审核 / 20 已审核
  orderTime: string;
  totalCount: number;
  totalPrice: number; // 分
  otherPrice: number; // 分
  items: OrderItem[];
  remark?: string | null;
}

export const STATUS_OPTIONS = [
  { label: '启用', value: 'ENABLE' },
  { label: '禁用', value: 'DISABLE' },
];

/** 本页管理的其它出入库/调拨/盘点单据类型 */
export const STOCK_ORDER_TYPES = [
  { label: '其它入库单', value: 'STOCK_IN' },
  { label: '其它出库单', value: 'STOCK_OUT' },
  { label: '库存调拨单', value: 'STOCK_MOVE' },
  { label: '库存盘点单', value: 'STOCK_CHECK' },
];

const BIZ_TYPE_LABELS: Record<string, string> = {
  PURCHASE_ORDER: '采购订单',
  PURCHASE_IN: '采购入库',
  PURCHASE_RETURN: '采购退货',
  SALE_ORDER: '销售订单',
  SALE_OUT: '销售出库',
  SALE_RETURN: '销售退货',
  STOCK_IN: '其它入库',
  STOCK_OUT: '其它出库',
  STOCK_MOVE: '库存调拨',
  STOCK_CHECK: '库存盘点',
};

/** 流水业务类型名称（兼容 _REVERSE 反审核、_OUT/_IN 调拨后缀） */
export function bizTypeLabel(bizType: string): string {
  let base = bizType;
  let suffix = '';
  if (base.endsWith('_REVERSE')) {
    base = base.slice(0, -8);
    suffix = '（反审核）';
  } else if (base.endsWith('_REVERSE_OUT') || base.endsWith('_REVERSE_IN')) {
    const dir = base.endsWith('_OUT') ? '调出' : '调入';
    base = base.replace(/_REVERSE_(OUT|IN)$/, '');
    suffix = `（反审核·${dir}）`;
  } else if (base.endsWith('_OUT') && base.startsWith('STOCK_MOVE')) {
    base = 'STOCK_MOVE';
    suffix = '（调出）';
  } else if (base.endsWith('_IN') && base.startsWith('STOCK_MOVE')) {
    base = 'STOCK_MOVE';
    suffix = '（调入）';
  }
  return `${BIZ_TYPE_LABELS[base] || base}${suffix}`;
}

/** 流水筛选用的业务类型下拉选项 */
export const BIZ_TYPE_OPTIONS: { label: string; value: string }[] = (() => {
  const opts: { label: string; value: string }[] = [];
  Object.keys(BIZ_TYPE_LABELS).forEach((k) => {
    if (k === 'STOCK_MOVE') {
      ['STOCK_MOVE_OUT', 'STOCK_MOVE_IN', 'STOCK_MOVE_REVERSE_OUT', 'STOCK_MOVE_REVERSE_IN'].forEach((v) =>
        opts.push({ label: bizTypeLabel(v), value: v }),
      );
    } else {
      opts.push({ label: bizTypeLabel(k), value: k });
      opts.push({ label: bizTypeLabel(`${k}_REVERSE`), value: `${k}_REVERSE` });
    }
  });
  return opts;
})();

/** 分 → 元（数值） */
export const fenToYuan = (fen?: number | null): number => Math.round(Number(fen || 0)) / 100;

/** 元 → 分（整数） */
export const yuanToFen = (yuan?: number | null): number => Math.round(Number(yuan || 0) * 100);

/** 分 → 带 ¥ 的展示文本 */
export const formatYuan = (fen?: number | null): string => `¥${fenToYuan(fen).toFixed(2)}`;
