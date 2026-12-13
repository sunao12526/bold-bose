// CRM 统计概览与聚合分析类型（金额在后端以「分」为单位存储，界面统一换算为「元」）
export interface StatSummary {
  clueTotal: number;
  clueTransformed: number;
  clueTransformRate: number; // 0~1
  customerTotal: number;
  poolCustomerTotal: number;
  dealCustomerTotal: number;
  businessTotal: number;
  wonBusinessTotal: number;
  contractCount: number;
  contractTotalPrice: number;
  receivableCount: number;
  receivableTotalPrice: number;
}

export interface ApprovedContractItem {
  id: number;
  orderDate: string;
  totalPrice: number;
  ownerUserId: number;
}

export interface ApprovedReceivableItem {
  id: number;
  returnTime: string;
  price: number;
  ownerUserId: number;
}

export interface MonthlyTrendItem {
  month: string;
  contractAmount: number;
  receivableAmount: number;
}

export interface OwnerRankItem {
  ownerUserId: number;
  contractCount: number;
  contractAmount: number; // 分
  receivableCount: number;
  receivableAmount: number; // 分
  returnRate: number; // %
}

export const yuan = (fen: number) => Number(((fen ?? 0) / 100).toFixed(2));

export const fmtYuan = (fen: number) =>
  `¥${yuan(fen).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const pct = (num: number, den: number) => (den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0);
