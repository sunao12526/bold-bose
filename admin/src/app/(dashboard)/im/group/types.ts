export interface ImGroupRecord {
  id: number;
  name: string;
  avatar: string | null;
  ownerUserId: number;
  notice: string | null;
  maxMembers: number;
  mutedAll: boolean;
  /** 1=正常, 0=已解散 */
  status: number;
  tenantId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ImGroupMemberRecord {
  id: number;
  groupId: number;
  userId: number;
  /** 0=普通成员, 1=管理员, 2=群主 */
  role: number;
  nickname: string | null;
  muted: boolean;
  muteUntil: string | null;
  createdAt: string;
}

export interface ImGroupDetailRecord extends ImGroupRecord {
  members: ImGroupMemberRecord[];
}

export interface SimpleUser {
  id: number;
  username: string;
  nickname?: string | null;
}

export const GROUP_ROLE_MAP: Record<number, { label: string; color: string }> = {
  0: { label: '普通成员', color: 'default' },
  1: { label: '管理员', color: 'blue' },
  2: { label: '群主', color: 'gold' },
};

export const GROUP_STATUS_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '正常', color: 'success' },
  0: { label: '已解散', color: 'default' },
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

export function isMemberEffectivelyMuted(member: ImGroupMemberRecord): boolean {
  if (!member.muted) return false;
  if (!member.muteUntil) return true;
  return new Date(member.muteUntil).getTime() > Date.now();
}
