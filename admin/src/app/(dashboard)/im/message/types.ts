export type CommonStatus = 'ENABLE' | 'DISABLE';

export interface ImPrivateMessageRecord {
  id: number;
  fromUserId: number;
  toUserId: number;
  /** 1=文本, 2=图片, 3=文件, 4=语音 */
  msgType: number;
  content: string;
  extra: Record<string, any> | null;
  recalled: boolean;
  recalledAt: string | null;
  tenantId: number;
  createdAt: string;
}

export interface ImGroupMessageRecord {
  id: number;
  groupId: number;
  fromUserId: number;
  msgType: number;
  content: string;
  extra: Record<string, any> | null;
  recalled: boolean;
  recalledAt: string | null;
  tenantId: number;
  createdAt: string;
}

export interface ImConversationReadRecord {
  id: number;
  userId: number;
  /** 1=单聊, 2=群聊 */
  conversationType: number;
  targetId: number;
  lastReadMsgId: number;
  updatedAt: string;
}

export interface ImSensitiveWordRecord {
  id: number;
  word: string;
  replaceTo: string;
  status: CommonStatus;
  tenantId: number;
  createdAt: string;
}

export interface ImStatisticsSummary {
  groupCount: number;
  privateMsgCount: number;
  groupMsgCount: number;
  sensitiveWordCount: number;
}

export interface SimpleUser {
  id: number;
  username: string;
  nickname?: string | null;
}

export interface SimpleFriend {
  id: number;
  friendUserId: number;
  remark: string | null;
}

export interface SimpleGroup {
  id: number;
  name: string;
}

export const MSG_TYPE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '文本', color: 'blue' },
  2: { label: '图片', color: 'green' },
  3: { label: '文件', color: 'purple' },
  4: { label: '语音', color: 'orange' },
};

export const CONVERSATION_TYPE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '单聊', color: 'blue' },
  2: { label: '群聊', color: 'geekblue' },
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
