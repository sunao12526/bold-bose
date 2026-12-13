import dayjs from 'dayjs';

export type CommonStatus = 'ENABLE' | 'DISABLE';
export type AlertOperator = '>' | '>=' | '<' | '<=' | '==' | '!=';

export interface SimpleProduct {
  id: number;
  name: string;
  productKey: string;
}

export interface SimpleDevice {
  id: number;
  deviceName: string;
  nickname?: string | null;
  productId: number;
}

export interface IotAlertConfig {
  id: number;
  name: string;
  productId: number;
  identifier: string;
  operator: AlertOperator;
  threshold: string;
  level: number; // 1=提示, 2=告警, 3=严重
  status: CommonStatus;
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IotAlertRecord {
  id: number;
  configId: number;
  configName: string;
  level: number; // 1=提示, 2=告警, 3=严重
  productId: number;
  deviceId: number;
  deviceName: string;
  identifier: string;
  actualValue: string;
  processStatus: boolean;
  processRemark?: string | null;
  processTime?: string | null;
  createdAt?: string;
}

export const COMMON_STATUS_OPTIONS = [
  { value: 'ENABLE', label: '启用' },
  { value: 'DISABLE', label: '禁用' },
];

export const OPERATOR_OPTIONS: { value: AlertOperator; label: string }[] = [
  { value: '>', label: '大于 (>)' },
  { value: '>=', label: '大于等于 (>=)' },
  { value: '<', label: '小于 (<)' },
  { value: '<=', label: '小于等于 (<=)' },
  { value: '==', label: '等于 (==)' },
  { value: '!=', label: '不等于 (!=)' },
];

export const ALERT_LEVEL_OPTIONS = [
  { value: 1, label: '提示', color: 'blue' },
  { value: 2, label: '告警', color: 'orange' },
  { value: 3, label: '严重', color: 'red' },
];

export const fmtTime = (v?: string | null) =>
  v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-';
