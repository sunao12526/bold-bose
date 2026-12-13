import dayjs from 'dayjs';

export interface SimpleEmployee {
  id: number;
  jobNumber: string;
  name: string;
  post?: string | null;
  baseSalary: number; // 分
  schemeId?: number | null;
  workStatus: number;
}

export interface HrmInsuranceScheme {
  id: number;
  name: string;
  city?: string | null;
  minBase: number; // 分
  maxBase: number; // 分
  personalRate: number; // 0~1
  companyRate: number; // 0~1
  status: 'ENABLE' | 'DISABLE';
  createdAt?: string;
  updatedAt?: string;
}

export interface HrmPayrollRecord {
  id: number;
  employeeId: number;
  month: string; // YYYY-MM
  baseSalary: number; // 分
  bonus: number; // 分
  allowance: number; // 分
  personalInsurance: number; // 分
  companyInsurance: number; // 分
  incomeTax: number; // 分
  actualPay: number; // 分
  status: number; // 0=待发放, 1=已发放
  payTime?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HrmPerformanceAssessment {
  id: number;
  employeeId: number;
  period: string;
  score?: number | null;
  grade?: string | null; // S | A | B | C | D
  comment?: string | null;
  status: number; // 0=评估中, 1=已完成
  evalTime?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const COMMON_STATUS_OPTIONS = [
  { value: 'ENABLE' as const, label: '启用', color: 'success' },
  { value: 'DISABLE' as const, label: '停用', color: 'default' },
];

export const PAYROLL_STATUS_OPTIONS = [
  { value: 0, label: '待发放', color: 'warning' },
  { value: 1, label: '已发放', color: 'success' },
];

export const PERF_STATUS_OPTIONS = [
  { value: 0, label: '评估中', color: 'processing' },
  { value: 1, label: '已完成', color: 'success' },
];

export const PERF_GRADE_COLORS: Record<string, string> = {
  S: 'gold',
  A: 'green',
  B: 'blue',
  C: 'orange',
  D: 'red',
};

export const calcGradeByScore = (score: number): string => {
  if (score >= 95) return 'S';
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  return 'D';
};

export const fmtTime = (val?: string | null) =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';

export const centsToYuan = (cents?: number | null) =>
  Number(((cents ?? 0) / 100).toFixed(2));

export const yuanToCents = (yuan?: number | null) =>
  Math.round(Number(yuan ?? 0) * 100);

export const fmtYuan = (cents?: number | null) =>
  `¥${centsToYuan(cents).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const fmtPercent = (rate?: number | null) =>
  `${(Number(rate ?? 0) * 100).toFixed(2)}%`;
