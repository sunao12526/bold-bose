export type CommonStatusType = 'ENABLE' | 'DISABLE';

export interface BpmCategoryRecord {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  status: CommonStatusType;
  sort: number;
  createdAt: string;
  updatedAt: string;
}

export interface BpmCategorySimple {
  id: number;
  name: string;
  code: string;
}

export interface BpmFormFieldItem {
  key: string;
  label: string;
  type: 'input' | 'textarea' | 'number' | 'date' | 'select';
  required?: boolean;
  placeholder?: string;
  options?: string[];
}

export interface BpmFormRecord {
  id: number;
  name: string;
  status: CommonStatusType;
  conf: Record<string, any>;
  fields: BpmFormFieldItem[] | any[];
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BpmNodeConfig {
  nodeKey: string;
  name: string;
  type: 'APPROVE' | 'CC';
  approveType?: 'OR' | 'AND';
  assigneeType?: 'USER' | 'ROLE' | 'DEPT_LEADER';
  assigneeIds?: number[];
}

export interface BpmModelRecord {
  id: number;
  key: string;
  name: string;
  categoryCode: string;
  formId?: number | null;
  description?: string | null;
  nodes: BpmNodeConfig[];
  version: number;
  deployed: boolean;
  status: CommonStatusType;
  createdAt: string;
  updatedAt: string;
}

export interface SimpleUserOption {
  id: number;
  username: string;
  nickname?: string | null;
}

export interface SimpleRoleOption {
  id: number;
  name: string;
  code: string;
}

export const COMMON_STATUS_OPTIONS = [
  { label: '启用', value: 'ENABLE' as const },
  { label: '禁用', value: 'DISABLE' as const },
];

export const NODE_TYPE_LABELS: Record<'APPROVE' | 'CC', string> = {
  APPROVE: '审批节点',
  CC: '抄送节点',
};

export const APPROVE_TYPE_LABELS: Record<'OR' | 'AND', string> = {
  OR: '或签（任一人通过）',
  AND: '会签（全部通过）',
};

export const ASSIGNEE_TYPE_LABELS: Record<'USER' | 'ROLE' | 'DEPT_LEADER', string> = {
  USER: '指定用户',
  ROLE: '指定角色',
  DEPT_LEADER: '发起人部门负责人',
};
