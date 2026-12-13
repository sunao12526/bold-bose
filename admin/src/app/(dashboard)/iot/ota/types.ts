import dayjs from 'dayjs';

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

export interface IotOtaFirmware {
  id: number;
  name: string;
  productId: number;
  version: string;
  fileUrl: string;
  fileSize: number;
  signMethod: string;
  signCode?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IotOtaTask {
  id: number;
  name: string;
  firmwareId: number;
  productId: number;
  deviceScope: number; // 1=全部设备, 2=指定设备
  deviceIds?: number[] | null;
  status: number; // 10=进行中, 20=已结束, 30=已取消
  totalCount: number;
  successCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export const SIGN_METHOD_OPTIONS = [
  { value: 'MD5', label: 'MD5' },
  { value: 'SHA256', label: 'SHA256' },
  { value: 'SHA1', label: 'SHA1' },
];

export const DEVICE_SCOPE_OPTIONS = [
  { value: 1, label: '产品下全部设备' },
  { value: 2, label: '指定设备列表' },
];

export const OTA_TASK_STATUS_OPTIONS = [
  { value: 10, label: '进行中', color: 'processing' },
  { value: 20, label: '已结束', color: 'success' },
  { value: 30, label: '已取消', color: 'default' },
];

export const fmtTime = (v?: string | null) =>
  v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-';

export const fmtBytes = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};
