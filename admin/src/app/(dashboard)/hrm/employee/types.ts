import dayjs from 'dayjs';

export interface HrmEmployee {
  id: number;
  jobNumber: string;
  name: string;
  mobile: string;
  email?: string | null;
  deptId?: number | null;
  post?: string | null;
  workStatus: number; // 1=正式, 2=试用期, 3=已离职
  entryDate: string;
  regularDate?: string | null;
  quitDate?: string | null;
  quitReason?: string | null;
  baseSalary: number; // 基本工资（分）
  schemeId?: number | null;
  userId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HrmEmployeeContract {
  id: number;
  employeeId: number;
  contractNo: string;
  type: number; // 1=固定期限, 2=无固定期限, 3=实习协议
  startDate: string;
  endDate?: string | null;
  status: number; // 1=生效中, 2=已终止
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SimpleDept {
  id: number;
  name: string;
  parentId?: number;
}

export interface SimpleInsuranceScheme {
  id: number;
  name: string;
  city?: string | null;
  status: string;
}

export interface HrmSummaryBrief {
  activeEmployeeCount: number;
  regularCount: number;
  probationCount: number;
  quitCount: number;
  pendingLeaveCount: number;
  totalActualPay: number;
}

export const WORK_STATUS_OPTIONS = [
  { value: 1, label: '正式员工', color: 'success' },
  { value: 2, label: '试用期', color: 'processing' },
  { value: 3, label: '已离职', color: 'default' },
];

export const CONTRACT_TYPE_OPTIONS = [
  { value: 1, label: '固定期限', color: 'blue' },
  { value: 2, label: '无固定期限', color: 'purple' },
  { value: 3, label: '实习协议', color: 'cyan' },
];

export const CONTRACT_STATUS_OPTIONS = [
  { value: 1, label: '生效中', color: 'success' },
  { value: 2, label: '已终止', color: 'default' },
];

export const fmtDate = (val?: string | null) =>
  val ? dayjs(val).format('YYYY-MM-DD') : '-';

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
