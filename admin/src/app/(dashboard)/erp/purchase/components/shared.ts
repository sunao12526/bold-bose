import { axiosInstance } from '@/lib/axios';

// ERP 采购/销售/财务公共类型与工具（金额单位：后端统一为「分」，界面展示/输入为「元」）

export type CommonStatusValue = 'ENABLE' | 'DISABLE';

export const COMMON_STATUS_OPTIONS = [
  { value: 'ENABLE', label: '启用' },
  { value: 'DISABLE', label: '停用' },
];

/** 单据审核状态：10=未审核，20=已审核 */
export const ORDER_STATUS_META: Record<number, { label: string; color: string }> = {
  10: { label: '未审核', color: 'orange' },
  20: { label: '已审核', color: 'green' },
};

export const ORDER_STATUS_OPTIONS = [
  { value: 10, label: '未审核' },
  { value: 20, label: '已审核' },
];

export interface ErpOrderItem {
  productId: number;
  warehouseId: number;
  toWarehouseId?: number;
  count: number;
  productPrice?: number; // 分
  totalPrice?: number; // 分
  remark?: string;
}

export interface ErpFinanceItem {
  bizId?: number;
  bizNo?: string;
  price: number; // 分
  remark?: string;
}

export interface ErpTradeOrder {
  id: number;
  no: string;
  type: string;
  status: number;
  partnerId: number | null;
  accountId: number | null;
  orderTime: string;
  totalCount: number;
  totalPrice: number; // 分
  otherPrice: number; // 分
  items: ErpOrderItem[];
  remark: string | null;
  creatorId: number;
  createdAt: string;
}

export interface ErpFinanceOrder {
  id: number;
  no: string;
  type: 'RECEIPT' | 'PAYMENT';
  status: number;
  partnerId: number;
  accountId: number;
  financeTime: string;
  totalPrice: number; // 分
  items: ErpFinanceItem[];
  remark: string | null;
  creatorId: number;
  createdAt: string;
}

export interface SimpleOption {
  id: number;
  name: string;
  [key: string]: any;
}

export interface PageResult<T> {
  items: T[];
  total: number;
}

/** 分 -> 带 ¥ 的元字符串 */
export function formatYuan(cents?: number | null): string {
  return `¥${((cents ?? 0) / 100).toFixed(2)}`;
}

/** 元 -> 分（四舍五入取整，避免浮点误差） */
export function yuanToCent(yuan?: number | null): number {
  return Math.round((yuan ?? 0) * 100);
}

/** 分 -> 元（数值） */
export function centToYuan(cents?: number | null): number {
  return (cents ?? 0) / 100;
}

/** 提取错误提示 */
export function errMsg(e: unknown, fallback = '操作失败'): string {
  return (e as { message?: string })?.message || fallback;
}

/** 拉取分页接口的前 100 条，用于下拉选项 */
export async function fetchPageOptions(url: string): Promise<SimpleOption[]> {
  const res = await axiosInstance.get<PageResult<SimpleOption>>(url, {
    params: { page: 1, pageSize: 100 },
  });
  return res.data?.items ?? [];
}

/** 把选项数组转换为 id -> name 的映射 */
export function toNameMap(list: SimpleOption[]): Record<number, string> {
  const map: Record<number, string> = {};
  list.forEach((i) => {
    map[i.id] = i.name;
  });
  return map;
}
