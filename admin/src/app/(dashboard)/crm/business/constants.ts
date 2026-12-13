'use client';

/** 商机状态组（后端 statusTypeId 为 Int?，无独立字典表） */
export const BUSINESS_STATUS_TYPE_OPTIONS = [
  { value: 1, label: '默认商机流程' },
  { value: 2, label: '大客户定制流程' },
  { value: 3, label: '渠道合作流程' },
];

/** 商机阶段（后端 statusId 为 Int?，创建默认 1） */
export const BUSINESS_STAGE_OPTIONS = [
  { value: 1, label: '初步沟通', percent: 10, color: 'default' },
  { value: 2, label: '需求调研', percent: 30, color: 'processing' },
  { value: 3, label: '方案报价', percent: 60, color: 'blue' },
  { value: 4, label: '商务谈判', percent: 80, color: 'geekblue' },
  { value: 5, label: '合同签约', percent: 95, color: 'cyan' },
];

/** 商机结单状态（对齐 Prisma schema：1=赢单, 2=输单, 3=无效） */
export const BUSINESS_END_STATUS_OPTIONS = [
  { value: 1, label: '赢单', color: 'success' },
  { value: 2, label: '输单', color: 'error' },
  { value: 3, label: '无效', color: 'default' },
];

export const getStatusTypeLabel = (id?: number | null) =>
  BUSINESS_STATUS_TYPE_OPTIONS.find((i) => i.value === id)?.label || (id ? `状态组 #${id}` : '-');

export const getStageMeta = (id?: number | null) =>
  BUSINESS_STAGE_OPTIONS.find((i) => i.value === id) ||
  (id ? { value: id, label: `阶段 #${id}`, percent: 0, color: 'blue' } : null);

export const getEndStatusMeta = (v?: number | null) =>
  BUSINESS_END_STATUS_OPTIONS.find((i) => i.value === v) || null;
