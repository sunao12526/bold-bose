// ERP 产品模块公共类型与工具函数（金额单位：分）

export interface ErpCategory {
  id: number;
  parentId: number;
  name: string;
  code: string;
  sort: number;
  status: 'ENABLE' | 'DISABLE';
  children?: ErpCategory[];
}

export interface ErpUnit {
  id: number;
  name: string;
  status: 'ENABLE' | 'DISABLE';
}

export interface ErpProduct {
  id: number;
  name: string;
  barCode: string;
  categoryId: number;
  unitId: number;
  status: 'ENABLE' | 'DISABLE';
  standard?: string | null;
  remark?: string | null;
  expiryDay?: number | null;
  weight?: number | null;
  purchasePrice: number; // 分
  salePrice: number; // 分
  minPrice: number; // 分
  createdAt?: string;
}

export const STATUS_OPTIONS = [
  { label: '启用', value: 'ENABLE' },
  { label: '禁用', value: 'DISABLE' },
];

/** 分 → 元（数值） */
export const fenToYuan = (fen?: number | null): number =>
  Math.round(Number(fen || 0)) / 100;

/** 元 → 分（整数） */
export const yuanToFen = (yuan?: number | null): number =>
  Math.round(Number(yuan || 0) * 100);

/** 分 → 带 ¥ 的展示文本 */
export const formatYuan = (fen?: number | null): string =>
  `¥${fenToYuan(fen).toFixed(2)}`;

/** 将扁平分类列表构造成树 */
export function buildCategoryTree(list: ErpCategory[]): ErpCategory[] {
  const map = new Map<number, ErpCategory>();
  list.forEach((c) => map.set(c.id, { ...c, children: [] }));
  const roots: ErpCategory[] = [];
  map.forEach((node) => {
    const parent = map.get(node.parentId);
    if (parent && node.parentId !== node.id) parent.children!.push(node);
    else roots.push(node);
  });
  const clean = (nodes: ErpCategory[]) =>
    nodes.forEach((n) => {
      if (n.children && n.children.length === 0) delete n.children;
      else if (n.children) clean(n.children);
    });
  clean(roots);
  return roots;
}
