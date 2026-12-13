export interface BrokerageUserRecord {
  id: number;
  userId: number;
  bindUserId?: number | null;
  bindUserTime?: string | null;
  brokerageEnabled: boolean;
  brokerageTime?: string | null;
  price: number; // 可用佣金（分）
  frozenPrice: number; // 冻结佣金（分）
  createdAt: string;
  updatedAt: string;
}

export interface BrokerageRecordItem {
  id: number;
  userId: number;
  bizId: string;
  bizType: number; // 1=一级推广, 2=二级推广, 3=提现
  title: string;
  price: number; // 佣金变动额（分）
  totalPrice: number; // 变动后余额（分）
  description?: string | null;
  status: number; // 0=待结算, 1=已结算, 2=已取消
  frozenDays: number;
  unfreezeTime?: string | null;
  sourceUserLevel?: number | null;
  sourceUserId?: number | null;
  createdAt: string;
}

export interface BrokerageWithdrawItem {
  id: number;
  userId: number;
  price: number; // 实际到账金额（分）
  feePrice: number; // 手续费（分）
  totalPrice: number; // 申请提现总额（分）
  type: number; // 1=钱包, 2=银行卡, 3=微信, 4=支付宝
  name?: string | null;
  accountNo?: string | null;
  bankName?: string | null;
  status: number; // 0=审核中, 10=审核通过, 20=审核驳回
  auditReason?: string | null;
  auditTime?: string | null;
  createdAt: string;
}

export const BIZ_TYPE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '一级推广佣金', color: 'blue' },
  2: { label: '二级推广佣金', color: 'geekblue' },
  3: { label: '佣金提现', color: 'purple' },
};

export const RECORD_STATUS_MAP: Record<number, { label: string; color: string }> = {
  0: { label: '待结算', color: 'orange' },
  1: { label: '已结算', color: 'green' },
  2: { label: '已取消', color: 'default' },
};

export const WITHDRAW_TYPE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '会员钱包', color: 'blue' },
  2: { label: '银行卡', color: 'cyan' },
  3: { label: '微信', color: 'green' },
  4: { label: '支付宝', color: 'geekblue' },
};

export const WITHDRAW_STATUS_MAP: Record<number, { label: string; color: string }> = {
  0: { label: '审核中', color: 'processing' },
  10: { label: '审核通过', color: 'success' },
  20: { label: '审核驳回', color: 'error' },
};

export const formatYuan = (cents?: number | null): string =>
  `¥${((cents ?? 0) / 100).toFixed(2)}`;

export const formatSignedYuan = (cents?: number | null): string => {
  const val = cents ?? 0;
  const prefix = val > 0 ? '+' : val < 0 ? '-' : '';
  return `${prefix}¥${(Math.abs(val) / 100).toFixed(2)}`;
};
