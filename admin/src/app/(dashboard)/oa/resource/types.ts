import dayjs from 'dayjs';

export type CommonStatusType = 'ENABLE' | 'DISABLE';

export interface SimpleUser {
  id: number;
  username: string;
  nickname: string;
}

export interface OaMeetingRoom {
  id: number;
  name: string;
  location: string | null;
  capacity: number;
  equipment: string | null;
  status: CommonStatusType;
  createdAt: string;
}

export interface OaMeetingRoomBooking {
  id: number;
  roomId: number;
  userId: number;
  subject: string;
  startTime: string;
  endTime: string;
  attendees: number[] | null;
  status: number; // 1=已预定, 0=已取消
  createdAt: string;
}

export interface OaVehicle {
  id: number;
  plateNumber: string;
  brand: string;
  seats: number;
  mileage: number;
  status: number; // 1=空闲, 2=使用中, 3=维保中
  createdAt: string;
}

export interface OaVehicleApply {
  id: number;
  vehicleId: number;
  userId: number;
  destination: string;
  reason: string;
  startTime: string;
  endTime: string;
  status: number; // 10=待审批, 20=已批准出行, 30=已驳回, 40=已归还
  returnAt: string | null;
  returnMileage: number | null;
  createdAt: string;
}

export interface OaSeal {
  id: number;
  name: string;
  type: number; // 1=公章, 2=合同章, 3=财务章, 4=法人章
  keeper: string | null;
  status: CommonStatusType;
  createdAt: string;
}

export interface OaSealApply {
  id: number;
  sealId: number;
  userId: number;
  title: string;
  count: number;
  reason: string;
  status: number; // 10=待审批, 20=已同意, 30=已拒绝
  auditTime: string | null;
  createdAt: string;
}

export const COMMON_STATUS_OPTIONS = [
  { value: 'ENABLE', label: '启用', color: 'green' },
  { value: 'DISABLE', label: '停用', color: 'default' },
] as const;

export const VEHICLE_STATUS_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '空闲', color: 'green' },
  2: { label: '使用中', color: 'processing' },
  3: { label: '维保中', color: 'warning' },
};

export const VEHICLE_APPLY_STATUS_MAP: Record<number, { label: string; color: string }> = {
  10: { label: '待审批', color: 'orange' },
  20: { label: '已批准出行', color: 'blue' },
  30: { label: '已驳回', color: 'red' },
  40: { label: '已归还', color: 'green' },
};

export const SEAL_TYPE_OPTIONS = [
  { value: 1, label: '公章', color: 'red' },
  { value: 2, label: '合同章', color: 'blue' },
  { value: 3, label: '财务章', color: 'gold' },
  { value: 4, label: '法人章', color: 'purple' },
] as const;

export const SEAL_APPLY_STATUS_MAP: Record<number, { label: string; color: string }> = {
  10: { label: '待审批', color: 'orange' },
  20: { label: '已同意', color: 'green' },
  30: { label: '已拒绝', color: 'red' },
};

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
