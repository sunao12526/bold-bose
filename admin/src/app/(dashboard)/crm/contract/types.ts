// 合同管理类型与工具（金额在后端以「分」为单位的整数存储，界面以「元」展示/录入）

export interface ContractRecord {
  id: number;
  name: string;
  no: string;
  customerId: number;
  businessId: number | null;
  orderDate: string;
  startTime: string | null;
  endTime: string | null;
  totalProductPrice: number;
  discountPercent: number;
  totalPrice: number;
  contactId: number | null;
  signUserId: number | null;
  ownerUserId: number;
  auditStatus: number;
  remark: string | null;
  createdAt: string;
}

export interface SimpleOption {
  id: number;
  name: string;
}

export const AUDIT_META: Record<number, { text: string; color: string }> = {
  0: { text: '未提交', color: 'default' },
  10: { text: '审批中', color: 'processing' },
  20: { text: '审批通过', color: 'success' },
  30: { text: '审批拒绝', color: 'error' },
};

export const AUDIT_OPTIONS = Object.entries(AUDIT_META).map(([value, m]) => ({
  value: Number(value),
  label: m.text,
}));

/** 分 -> 元（数值） */
export const fenToYuan = (fen?: number | null): number => Number(((fen ?? 0) / 100).toFixed(2));

/** 元 -> 分（整数） */
export const yuanToFen = (yuan?: number | null): number => Math.round((yuan ?? 0) * 100);

/** 金额展示：分 -> ¥1,234.56 */
export const formatMoney = (fen?: number | null): string =>
  `¥${fenToYuan(fen).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
