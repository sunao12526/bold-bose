import dayjs from 'dayjs';

export type CommonStatus = 'ENABLE' | 'DISABLE';

export interface WmsWarehouse {
  id: number;
  warehouseCode: string;
  warehouseName: string;
  remark?: string | null;
  status: CommonStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface WmsMerchant {
  id: number;
  merchantCode: string;
  merchantName: string;
  merchantType: number; // 1=供应商, 2=客户, 3=承运商
  contactName?: string | null;
  mobile?: string | null;
  address?: string | null;
  status: CommonStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface WmsItemCategory {
  id: number;
  parentId: number;
  name: string;
  sort: number;
  status: CommonStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface WmsItemCategoryNode extends WmsItemCategory {
  children?: WmsItemCategoryNode[];
}

export interface WmsItem {
  id: number;
  itemCode: string;
  itemName: string;
  categoryId?: number | null;
  unit: string;
  skuCode?: string | null;
  spec?: string | null;
  remark?: string | null;
  status: CommonStatus;
  createdAt?: string;
  updatedAt?: string;
}

export const STATUS_OPTIONS: { label: string; value: CommonStatus }[] = [
  { label: '启用', value: 'ENABLE' },
  { label: '禁用', value: 'DISABLE' },
];

export const MERCHANT_TYPE_OPTIONS = [
  { label: '供应商', value: 1 },
  { label: '客户', value: 2 },
  { label: '承运商', value: 3 },
];

export const MERCHANT_TYPE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '供应商', color: 'blue' },
  2: { label: '客户', color: 'green' },
  3: { label: '承运商', color: 'purple' },
};

export const formatDateTime = (val?: string | null): string =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';

/** 将扁平分类列表构造成树形结构（兼容孤儿节点挂在顶层） */
export function buildCategoryTree(list: WmsItemCategory[]): WmsItemCategoryNode[] {
  const map = new Map<number, WmsItemCategoryNode>();
  list.forEach((item) => map.set(item.id, { ...item }));
  const roots: WmsItemCategoryNode[] = [];
  list.forEach((item) => {
    const node = map.get(item.id)!;
    if (item.parentId && map.has(item.parentId) && item.parentId !== item.id) {
      const parent = map.get(item.parentId)!;
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

/** 获取指定分类的所有子孙 ID（含自身），编辑时防止出现循环引用 */
export function getDescendantIds(list: WmsItemCategory[], rootId: number): Set<number> {
  const result = new Set<number>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of list) {
      if (result.has(item.parentId) && !result.has(item.id)) {
        result.add(item.id);
        changed = true;
      }
    }
  }
  return result;
}
