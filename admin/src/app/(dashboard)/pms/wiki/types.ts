import type { DataNode } from 'antd/es/tree';

export interface PmsKnowledgeLibrary {
  id: number;
  name: string;
  description?: string | null;
  ownerUserId: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PmsKnowledgeDoc {
  id: number;
  libraryId: number;
  parentId: number;
  title: string;
  content: string;
  viewCount: number;
  likeCount: number;
  deletedAt?: string | null;
  creatorId: number;
  createdAt: string;
  updatedAt: string;
}

export interface SimpleUser {
  id: number;
  username: string;
  nickname: string;
}

export function formatDateTimeStr(val?: string | null): string {
  if (!val) return '-';
  return String(val).replace('T', ' ').slice(0, 16);
}

export function formatUserLabel(userId: number, users: SimpleUser[]): string {
  const found = users.find((u) => u.id === userId);
  if (!found) return `用户 #${userId}`;
  return found.nickname ? `${found.nickname} (${found.username})` : found.username;
}

/**
 * 将同知识库空间内的平铺文档列表转换为 AntD Tree 所需的树形节点结构
 */
export function buildDocTree(docs: PmsKnowledgeDoc[]): DataNode[] {
  const idSet = new Set(docs.map((d) => d.id));
  const childrenMap = new Map<number, PmsKnowledgeDoc[]>();

  for (const doc of docs) {
    const pid = doc.parentId && idSet.has(doc.parentId) && doc.parentId !== doc.id ? doc.parentId : 0;
    const list = childrenMap.get(pid) || [];
    list.push(doc);
    childrenMap.set(pid, list);
  }

  const buildNodes = (parentId: number): DataNode[] => {
    const list = childrenMap.get(parentId) || [];
    return list.map((doc) => ({
      key: doc.id,
      title: doc.title,
      children: buildNodes(doc.id),
    }));
  };

  return buildNodes(0);
}
