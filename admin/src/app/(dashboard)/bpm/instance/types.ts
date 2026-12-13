export const BPM_STATUS_MAP: Record<number, { text: string; color: string }> = {
  1: { text: '审批中', color: 'processing' },
  2: { text: '已通过', color: 'success' },
  3: { text: '已驳回', color: 'error' },
  4: { text: '已取消', color: 'default' },
  5: { text: '已转办', color: 'warning' },
};

export const INSTANCE_STATUS_OPTIONS = [
  { label: '审批中', value: 1 },
  { label: '已通过', value: 2 },
  { label: '已驳回', value: 3 },
  { label: '已取消', value: 4 },
];

export const LEAVE_TYPE_MAP: Record<number, string> = {
  1: '病假',
  2: '事假',
  3: '年假',
  4: '调休',
  5: '其他假期',
};

export const LEAVE_TYPE_OPTIONS = Object.entries(LEAVE_TYPE_MAP).map(([k, v]) => ({
  label: v,
  value: Number(k),
}));

export interface BpmInstanceNode {
  nodeKey: string;
  name: string;
  type: 'APPROVE' | 'CC';
  approveType?: 'OR' | 'AND';
  assigneeType?: 'USER' | 'ROLE' | 'DEPT_LEADER';
  assigneeIds?: number[];
}

export interface BpmProcessInstanceRecord {
  id: number;
  modelId: number;
  modelKey: string;
  name: string;
  categoryCode: string;
  startUserId: number;
  status: number;
  formVariables?: Record<string, any> | null;
  businessKey?: string | null;
  currentNodeIndex: number;
  endTime?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BpmInstanceTaskRecord {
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
}

export interface BpmInstanceCopyRecord {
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

export interface BpmProcessInstanceDetail extends BpmProcessInstanceRecord {
  model?: {
    id: number;
    key: string;
    name: string;
    version: number;
    nodes: BpmInstanceNode[];
  };
  tasks: BpmInstanceTaskRecord[];
  copies: BpmInstanceCopyRecord[];
}

export interface BpmOaLeaveRecord {
  id: number;
  userId: number;
  type: number;
  reason: string;
  startTime: string;
  endTime: string;
  day: number;
  status: number;
  processInstanceId?: number | null;
  createdAt: string;
}
