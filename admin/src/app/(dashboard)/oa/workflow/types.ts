import dayjs from 'dayjs';

export interface SimpleUser {
  id: number;
  username: string;
  nickname: string;
}

export interface OaReimbursementDetail {
  category: string;
  amount: number; // 后端单位：分（整数）
  remark?: string;
}

export interface OaReimbursement {
  id: number;
  no: string;
  userId: number;
  type: number; // 1=日常报销, 2=差旅报销
  title: string;
  totalAmount: number; // 后端单位：分（整数）
  details: OaReimbursementDetail[];
  status: number; // 10=待审批, 20=已审批待付款, 30=已驳回, 40=已打款
  auditTime: string | null;
  payTime: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OaOfficialDoc {
  id: number;
  docNo: string;
  direction: number; // 1=发文, 2=收文
  title: string;
  urgency: number; // 1=平件, 2=急件, 3=特急
  content: string;
  status: number; // 0=拟稿, 1=已签发/已签收
  creatorId: number;
  handleAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const REIMBURSEMENT_TYPE_OPTIONS = [
  { value: 1, label: '日常报销', color: 'blue' },
  { value: 2, label: '差旅报销', color: 'cyan' },
] as const;

export const REIMBURSEMENT_STATUS_MAP: Record<number, { label: string; color: string }> = {
  10: { label: '待审批', color: 'orange' },
  20: { label: '已审批待付款', color: 'blue' },
  30: { label: '已驳回', color: 'red' },
  40: { label: '已打款', color: 'green' },
};

export const OFFICIAL_DOC_DIRECTION_OPTIONS = [
  { value: 1, label: '发文', color: 'blue' },
  { value: 2, label: '收文', color: 'purple' },
] as const;

export const OFFICIAL_DOC_URGENCY_OPTIONS = [
  { value: 1, label: '平件', color: 'default' },
  { value: 2, label: '急件', color: 'orange' },
  { value: 3, label: '特急', color: 'red' },
] as const;

export function formatCents(cents?: number | null): string {
  const num = Number(cents ?? 0);
  return `¥${(num / 100).toFixed(2)}`;
}

export function yuanToCents(yuan: number): number {
  return Math.round(Number(yuan || 0) * 100);
}

export function formatDateTime(val?: string | null, fmt = 'YYYY-MM-DD HH:mm'): string {
  if (!val) return '-';
  const d = dayjs(val);
  return d.isValid() ? d.format(fmt) : '-';
}

export function getUserDisplay(userId: number, userMap: Record<number, SimpleUser>): string {
  const user = userMap[userId];
  if (!user) return `用户 #${userId}`;
  return user.nickname ? `${user.nickname} (${user.username})` : user.username;
}

export function getDocStatusMeta(direction: number, status: number) {
  if (status === 1) {
    return { label: direction === 1 ? '已签发' : '已签收', color: 'green' };
  }
  return { label: direction === 1 ? '拟稿待签发' : '待签收', color: 'orange' };
}
