import dayjs from 'dayjs';

export interface OaAnnouncement {
  id: number;
  title: string;
  type: number; // 1=通知, 2=公告, 3=制度
  content: string;
  top: boolean;
  status: number; // 0=草稿, 1=已发布
  publishAt: string | null;
  creatorId: number;
  createdAt: string;
  updatedAt: string;
}

export interface OaSchedule {
  id: number;
  userId: number;
  title: string;
  content: string | null;
  startTime: string;
  endTime: string;
  location: string | null;
  allDay: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OaStatisticsSummary {
  announcementCount: number;
  activeBookingCount: number;
  pendingVehicleApplies: number;
  pendingSealApplies: number;
  pendingReimbursements: number;
}

export interface SimpleUser {
  id: number;
  username: string;
  nickname: string;
}

export const ANNOUNCEMENT_TYPE_OPTIONS = [
  { value: 1, label: '通知', color: 'blue' },
  { value: 2, label: '公告', color: 'purple' },
  { value: 3, label: '制度', color: 'geekblue' },
] as const;

export const ANNOUNCEMENT_STATUS_OPTIONS = [
  { value: 1, label: '已发布', color: 'green' },
  { value: 0, label: '草稿', color: 'default' },
] as const;

export function getAnnouncementTypeMeta(type: number) {
  return (
    ANNOUNCEMENT_TYPE_OPTIONS.find((item) => item.value === type) || {
      value: type,
      label: `类型 ${type}`,
      color: 'default',
    }
  );
}

export function getAnnouncementStatusMeta(status: number) {
  return (
    ANNOUNCEMENT_STATUS_OPTIONS.find((item) => item.value === status) || {
      value: status,
      label: `状态 ${status}`,
      color: 'default',
    }
  );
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
