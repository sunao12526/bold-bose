import type { BpmProcessInstanceRecord } from '../instance/types';

export interface BpmTaskItem {
  id: number;
  processInstanceId: number;
  nodeKey: string;
  nodeName: string;
  nodeIndex: number;
  assigneeUserId: number;
  status: number;
  reason?: string | null;
  endTime?: string | null;
  createdAt: string;
  processInstance?: BpmProcessInstanceRecord;
}

export interface BpmCopyItem {
  id: number;
  processInstanceId: number;
  processInstanceName: string;
  startUserId: number;
  userId: number;
  nodeKey?: string | null;
  nodeName?: string | null;
  read: boolean;
  createdAt: string;
}

export type TaskAuditAction = 'approve' | 'reject';

export interface SimpleUserItem {
  id: number;
  username: string;
  nickname?: string | null;
}
