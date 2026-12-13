export interface PmsProject {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  ownerUserId: number;
  status: number; // 10=进行中, 20=已完成, 30=已归档
  progress: number; // 0-100
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PmsProjectMember {
  id: number;
  projectId: number;
  userId: number;
  role: number; // 1=普通成员, 2=管理员, 3=负责人
  createdAt: string;
}

export interface PmsIteration {
  id: number;
  projectId: number;
  name: string;
  goal?: string | null;
  status: number; // 0=规划中, 1=进行中, 2=已完成
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PmsGlobalWorkbench {
  projectCount: number;
  workItemCount: number;
  libraryCount: number;
  docCount: number;
}

export interface PmsProjectWorkbench {
  project: PmsProject;
  todoCount: number;
  doingCount: number;
  doneCount: number;
  estimatedHours: number;
  actualHours: number;
}

export interface SimpleUser {
  id: number;
  username: string;
  nickname: string;
}

export const PROJECT_STATUS_MAP: Record<number, { label: string; color: string }> = {
  10: { label: '进行中', color: 'processing' },
  20: { label: '已完成', color: 'success' },
  30: { label: '已归档', color: 'default' },
};

export const PROJECT_STATUS_OPTIONS = [
  { label: '进行中', value: 10 },
  { label: '已完成', value: 20 },
  { label: '已归档', value: 30 },
];

export const MEMBER_ROLE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '普通成员', color: 'default' },
  2: { label: '管理员', color: 'blue' },
  3: { label: '负责人', color: 'gold' },
};

export const MEMBER_ROLE_OPTIONS = [
  { label: '普通成员', value: 1 },
  { label: '管理员', value: 2 },
  { label: '负责人', value: 3 },
];

export const ITERATION_STATUS_MAP: Record<number, { label: string; color: string }> = {
  0: { label: '规划中', color: 'default' },
  1: { label: '进行中', color: 'processing' },
  2: { label: '已完成', color: 'success' },
};

export const ITERATION_STATUS_OPTIONS = [
  { label: '规划中', value: 0 },
  { label: '进行中', value: 1 },
  { label: '已完成', value: 2 },
];

export function formatDateStr(val?: string | null): string {
  if (!val) return '-';
  return String(val).slice(0, 10);
}

export function formatUserLabel(userId: number, users: SimpleUser[]): string {
  const found = users.find((u) => u.id === userId);
  if (!found) return `用户 #${userId}`;
  return found.nickname ? `${found.nickname} (${found.username})` : found.username;
}
