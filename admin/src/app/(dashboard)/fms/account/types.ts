export type CommonStatus = 'ENABLE' | 'DISABLE';

export interface FmsAccountSet {
  id: number;
  name: string;
  companyName: string;
  startPeriod: string;
  currentPeriod: string;
  baseCurrency: string;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FmsCurrency {
  id: number;
  accountSetId: number;
  code: string;
  name: string;
  exchangeRate: number;
  isBase: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FmsSubject {
  id: number;
  accountSetId: number;
  code: string;
  name: string;
  category: number; // 1=资产, 2=负债, 3=权益, 4=成本, 5=损益
  balanceDir: number; // 1=借方, -1=贷方
  initialBalance: number; // 单位：分
  parentId: number;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FmsSubjectTreeNode extends FmsSubject {
  children?: FmsSubjectTreeNode[];
}

export interface FmsVoucherWord {
  id: number;
  accountSetId: number;
  word: string;
  title: string;
  isDefault: boolean;
  createdAt: string;
}

export interface FmsVoucherEntry {
  id: number;
  voucherId: number;
  digest: string;
  subjectId: number;
  debit: number; // 单位：分
  credit: number; // 单位：分
  currency: string;
}

export interface FmsVoucher {
  id: number;
  accountSetId: number;
  period: string;
  voucherWord: string;
  voucherNo: number;
  voucherDate: string;
  attachments: number;
  totalDebit: number; // 单位：分
  totalCredit: number; // 单位：分
  status: number; // 10=草稿, 20=已审核, 30=已过账
  creatorId: number;
  auditorId?: number | null;
  posterId?: number | null;
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
  entries?: FmsVoucherEntry[];
}

export interface FmsTrialBalanceRow {
  subjectId: number;
  code: string;
  name: string;
  category: number;
  balanceDir: number;
  initialBalance: number;
  periodDebit: number;
  periodCredit: number;
  endingBalance: number;
}

export interface FmsTrialBalanceResult {
  accountSetId: number;
  period: string;
  rows: FmsTrialBalanceRow[];
  totalPeriodDebit: number;
  totalPeriodCredit: number;
  balanced: boolean;
}

export interface FmsFinancialStatements {
  accountSetId: number;
  period: string;
  balanceSheet: {
    totalAssets: number;
    totalLiabilities: number;
    totalEquity: number;
    undistributedProfit: number;
    balanced: boolean;
  };
  incomeStatement: {
    operatingIncome: number;
    operatingCostAndExpense: number;
    netProfit: number;
  };
}

export const COMMON_STATUS_OPTIONS: Array<{ value: CommonStatus; label: string; color: string }> = [
  { value: 'ENABLE', label: '启用', color: 'green' },
  { value: 'DISABLE', label: '停用', color: 'default' },
];

export const SUBJECT_CATEGORY_OPTIONS: Array<{ value: number; label: string; color: string }> = [
  { value: 1, label: '资产类', color: 'blue' },
  { value: 2, label: '负债类', color: 'orange' },
  { value: 3, label: '所有者权益', color: 'purple' },
  { value: 4, label: '成本类', color: 'cyan' },
  { value: 5, label: '损益类', color: 'magenta' },
];

export const BALANCE_DIR_OPTIONS: Array<{ value: number; label: string; color: string }> = [
  { value: 1, label: '借方', color: 'geekblue' },
  { value: -1, label: '贷方', color: 'volcano' },
];

export const VOUCHER_STATUS_MAP: Record<number, { label: string; color: string }> = {
  10: { label: '草稿', color: 'default' },
  20: { label: '已审核', color: 'processing' },
  30: { label: '已过账', color: 'success' },
};

/** 精确将元转换为分（整数），避免二进制浮点运算误差 */
export function yuanToFen(val: number | string | null | undefined): number {
  if (val === null || val === undefined || val === '') return 0;
  const num = typeof val === 'number' ? val : Number(String(val).trim());
  if (!Number.isFinite(num)) return 0;
  const fixed = num.toFixed(2);
  const negative = fixed.startsWith('-');
  const [intPart, decPart = '00'] = fixed.replace(/^-/, '').split('.');
  const fen = Number(intPart) * 100 + Number(decPart.padEnd(2, '0').slice(0, 2));
  return negative ? -fen : fen;
}

/** 将整数分转换为元数值，供表单 InputNumber 回填 */
export function fenToYuanNumber(fen: number | null | undefined): number {
  const safe = Math.trunc(Number(fen || 0));
  return Number((safe / 100).toFixed(2));
}

/** 将整数分格式化为千分位人民币金额字符串 */
export function formatFen(fen: number | null | undefined, withSymbol = true): string {
  const safe = Math.trunc(Number(fen || 0));
  const negative = safe < 0;
  const abs = Math.abs(safe);
  const intPart = Math.floor(abs / 100).toLocaleString('zh-CN');
  const decPart = String(abs % 100).padStart(2, '0');
  const prefix = `${negative ? '-' : ''}${withSymbol ? '¥' : ''}`;
  return `${prefix}${intPart}.${decPart}`;
}

/** 按 parentId 构建会计科目树（保持 code 升序） */
export function buildSubjectTree(subjects: FmsSubject[]): FmsSubjectTreeNode[] {
  const map = new Map<number, FmsSubjectTreeNode>();
  subjects.forEach((s) => map.set(s.id, { ...s }));
  const roots: FmsSubjectTreeNode[] = [];
  subjects.forEach((s) => {
    const node = map.get(s.id)!;
    if (s.parentId && s.parentId > 0 && map.has(s.parentId) && s.parentId !== s.id) {
      const parent = map.get(s.parentId)!;
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}
