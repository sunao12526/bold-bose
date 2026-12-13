// 回款计划 / 回款记录类型与工具（金额后端以「分」为单位的整数，界面以「元」展示/录入）
export { fenToYuan, yuanToFen, formatMoney, AUDIT_META, AUDIT_OPTIONS } from '../contract/types';

export interface PlanRecord {
  id: number;
  period: number;
  receivableId: number | null;
  price: number;
  returnTime: string;
  returnType: number;
  remindDays: number;
  remindTime: string | null;
  customerId: number;
  contractId: number;
  remark: string | null;
}

export interface ReceivableRecord {
  id: number;
  no: string;
  planId: number | null;
  customerId: number;
  contractId: number;
  returnTime: string;
  returnType: number;
  price: number;
  auditStatus: number;
  remark: string | null;
  createdAt: string;
}

// 后端 returnType 仅为整数（默认 1），此处沿用 CRM 常见回款方式字典
export const RETURN_TYPE_OPTIONS = [
  { value: 1, label: '支票' },
  { value: 2, label: '现金' },
  { value: 3, label: '邮政汇款' },
  { value: 4, label: '电汇' },
  { value: 5, label: '网上转账' },
  { value: 6, label: '支付宝' },
  { value: 7, label: '微信支付' },
  { value: 8, label: '其他' },
];

export const returnTypeText = (v: number) =>
  RETURN_TYPE_OPTIONS.find((o) => o.value === v)?.label ?? `类型 ${v}`;
