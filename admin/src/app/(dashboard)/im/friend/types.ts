export interface ImFriendRecord {
  id: number;
  userId: number;
  friendUserId: number;
  remark: string | null;
  pinned: boolean;
  muted: boolean;
  blocked: boolean;
  tenantId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ImFriendRequestRecord {
  id: number;
  fromUserId: number;
  toUserId: number;
  message: string | null;
  /** 0=待处理, 1=已同意, 2=已拒绝 */
  status: number;
  handleTime: string | null;
  tenantId: number;
  createdAt: string;
}

export interface SimpleUser {
  id: number;
  username: string;
  nickname?: string | null;
}

export const FRIEND_REQUEST_STATUS_MAP: Record<
  number,
  { label: string; color: string }
> = {
  0: { label: '待处理', color: 'processing' },
  1: { label: '已同意', color: 'success' },
  2: { label: '已拒绝', color: 'error' },
};

export function formatUserLabel(
  userId: number,
  userMap: Map<number, SimpleUser>,
): string {
  const user = userMap.get(userId);
  if (!user) return `用户 #${userId}`;
  const display = user.nickname || user.username;
  return `${display} (#${user.id})`;
}
