import dayjs from 'dayjs';

export interface SimpleEmployee {
  id: number;
  jobNumber: string;
  name: string;
  post?: string | null;
  workStatus: number;
}

export interface HrmAttendanceClock {
  id: number;
  employeeId: number;
  clockDate: string; // YYYY-MM-DD
  clockInAt?: string | null;
  clockOutAt?: string | null;
  status: number; // 1=正常, 2=迟到/早退, 3=缺卡
  location?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HrmAttendanceLeave {
  id: number;
  employeeId: number;
  leaveType: number; // 1=年假, 2=事假, 3=病假, 4=调休
  startTime: string;
  endTime: string;
  days: number;
  reason: string;
  status: number; // 10=待审批, 20=已同意, 30=已拒绝
  auditTime?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HrmStatisticsSummary {
  activeEmployeeCount: number;
  regularCount: number;
  probationCount: number;
  quitCount: number;
  pendingLeaveCount: number;
  totalActualPay: number; // 分
}

export const CLOCK_STATUS_OPTIONS = [
  { value: 1, label: '正常', color: 'success' },
  { value: 2, label: '迟到/早退', color: 'warning' },
  { value: 3, label: '缺卡', color: 'error' },
];

export const LEAVE_TYPE_OPTIONS = [
  { value: 1, label: '年假', color: 'blue' },
  { value: 2, label: '事假', color: 'orange' },
  { value: 3, label: '病假', color: 'red' },
  { value: 4, label: '调休', color: 'cyan' },
];

export const LEAVE_STATUS_OPTIONS = [
  { value: 10, label: '待审批', color: 'processing' },
  { value: 20, label: '已同意', color: 'success' },
  { value: 30, label: '已拒绝', color: 'error' },
];

export const fmtTime = (val?: string | null) =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';

export const fmtClockTime = (val?: string | null) =>
  val ? dayjs(val).format('HH:mm:ss') : '-';

export const fmtYuan = (cents?: number | null) =>
  `¥${((cents ?? 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
