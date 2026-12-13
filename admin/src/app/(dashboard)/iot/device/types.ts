import dayjs from 'dayjs';

export type CommonStatus = 'ENABLE' | 'DISABLE';

export interface SimpleProduct {
  id: number;
  name: string;
  productKey: string;
}

export interface SimpleThingModel {
  id: number;
  productId: number;
  identifier: string;
  name: string;
  type: number; // 1=属性, 2=服务, 3=事件
  dataType: string;
  property?: Record<string, any> | null;
}

export interface IotDeviceGroup {
  id: number;
  name: string;
  status: CommonStatus;
  description?: string | null;
  createdAt?: string;
}

export interface IotDevice {
  id: number;
  deviceName: string;
  nickname?: string | null;
  productId: number;
  productKey: string;
  deviceSecret: string;
  groupId?: number | null;
  state: number; // 0=未激活, 1=在线, 2=离线
  onlineTime?: string | null;
  offlineTime?: string | null;
  firmwareId?: number | null;
  shadow?: Record<string, any> | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IotDeviceMessage {
  id: number;
  deviceId: number;
  productKey: string;
  deviceName: string;
  type: string; // property | event | service
  method: string;
  upstream: boolean;
  params?: Record<string, any> | null;
  reply?: Record<string, any> | null;
  createdAt?: string;
}

export interface IotStatisticsSummary {
  productCount: number;
  deviceCount: number;
  onlineDeviceCount: number;
  offlineDeviceCount: number;
  unhandledAlertCount: number;
  messageCount: number;
}

export const COMMON_STATUS_OPTIONS = [
  { value: 'ENABLE', label: '启用' },
  { value: 'DISABLE', label: '禁用' },
];

export const DEVICE_STATE_OPTIONS = [
  { value: 0, label: '未激活', color: 'default' },
  { value: 1, label: '在线', color: 'green' },
  { value: 2, label: '离线', color: 'red' },
];

export const MESSAGE_TYPE_OPTIONS = [
  { value: 'property', label: '属性上报', color: 'blue' },
  { value: 'service', label: '服务指令', color: 'purple' },
  { value: 'event', label: '事件上报', color: 'orange' },
];

export const fmtTime = (v?: string | null) =>
  v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-';
