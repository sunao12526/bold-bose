export interface PmsWorkItem {
  id: number;
  projectId: number;
  iterationId?: number | null;
  type: number; // 1=需求, 2=任务, 3=缺陷
  title: string;
  description?: string | null;
  priority: number; // 1=低, 2=中, 3=高, 4=紧急
  status: number; // 10=待处理, 20=进行中, 30=已完成, 40=已关闭
  assigneeUserId?: number | null;
  creatorId: number;
  estimatedHours: number;
  actualHours: number;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PmsWorkLog {
  id: number;
  workItemId: number;
  userId: number;
  hours: number;
  content?: string | null;
  createdAt: string;
  workItemTitle?: string;
}

export interface SimpleProject {
  id: number;
  code: string;
  name: string;
  progress: number;
  status: number;
}

export interface SimpleIteration {
  id: number;
  projectId: number;
  name: string;
  status: number;
}

export interface SimpleUser {
  id: number;
  username: string;
  nickname: string;
}

export interface ProjectWorkSummary {
  project: SimpleProject;
  todoCount: number;
  doingCount: number;
  doneCount: number;
  estimatedHours: number;
  actualHours: number;
}

export const WORK_ITEM_TYPE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '需求', color: 'blue' },
  2: { label: '任务', color: 'cyan' },
  3: { label: '缺陷', color: 'red' },
};

export const WORK_ITEM_TYPE_OPTIONS = [
  { label: '需求', value: 1 },
  { label: '任务', value: 2 },
  { label: '缺陷', value: 3 },
];

export const WORK_ITEM_PRIORITY_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '低', color: 'default' },
  2: { label: '中', color: 'blue' },
  3: { label: '高', color: 'orange' },
  4: { label: '紧急', color: 'red' },
};

export const WORK_ITEM_PRIORITY_OPTIONS = [
  { label: '低', value: 1 },
  { label: '中', value: 2 },
  { label: '高', value: 3 },
  { label: '紧急', value: 4 },
];

export const WORK_ITEM_STATUS_MAP: Record<number, { label: string; color: string }> = {
  10: { label: '待处理', color: 'default' },
  20: { label: '进行中', color: 'processing' },
  30: { label: '已完成', color: 'success' },
  40: { label: '已关闭', color: 'warning' },
};

export const WORK_ITEM_STATUS_OPTIONS = [
  { label: '待处理', value: 10 },
  { label: '进行中', value: 20 },
  { label: '已完成', value: 30 },
  { label: '已关闭', value: 40 },
];

export function formatDateStr(val?: string | null): string {
  if (!val) return '-';
  return String(val).slice(0, 10);
}

export function formatUserLabel(userId: number | null | undefined, users: SimpleUser[]): string {
  if (!userId) return '未指派';
  const found = users.find((u) => u.id === userId);
  if (!found) return `用户 #${userId}`;
  return found.nickname ? `${found.nickname} (${found.username})` : found.username;
}
