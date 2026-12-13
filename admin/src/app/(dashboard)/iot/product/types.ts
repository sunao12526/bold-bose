import dayjs from 'dayjs';

export type CommonStatus = 'ENABLE' | 'DISABLE';

export interface IotProductCategory {
  id: number;
  name: string;
  sort: number;
  status: CommonStatus;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IotProduct {
  id: number;
  name: string;
  productKey: string;
  categoryId: number;
  deviceType: number; // 0=直连设备, 1=网关设备, 2=网关子设备
  netType: number; // 0=WiFi, 1=蜂窝网络, 2=以太网, 3=其他
  protocolType: string;
  status: number; // 0=开发中, 1=已发布
  picUrl?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IotThingModel {
  id: number;
  productId: number;
  productKey: string;
  identifier: string;
  name: string;
  type: number; // 1=属性, 2=服务, 3=事件
  dataType: string;
  property?: Record<string, any> | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const COMMON_STATUS_OPTIONS = [
  { value: 'ENABLE', label: '启用' },
  { value: 'DISABLE', label: '禁用' },
];

export const PRODUCT_STATUS_OPTIONS = [
  { value: 0, label: '开发中', color: 'default' },
  { value: 1, label: '已发布', color: 'green' },
];

export const DEVICE_TYPE_OPTIONS = [
  { value: 0, label: '直连设备' },
  { value: 1, label: '网关设备' },
  { value: 2, label: '网关子设备' },
];

export const NET_TYPE_OPTIONS = [
  { value: 0, label: 'WiFi' },
  { value: 1, label: '蜂窝网络' },
  { value: 2, label: '以太网' },
  { value: 3, label: '其他' },
];

export const PROTOCOL_OPTIONS = [
  { value: 'MQTT', label: 'MQTT' },
  { value: 'CoAP', label: 'CoAP' },
  { value: 'HTTP', label: 'HTTP' },
  { value: 'TCP', label: 'TCP' },
  { value: 'Modbus', label: 'Modbus' },
];

export const THING_MODEL_TYPE_OPTIONS = [
  { value: 1, label: '属性', color: 'blue' },
  { value: 2, label: '服务', color: 'purple' },
  { value: 3, label: '事件', color: 'orange' },
];

export const DATA_TYPE_OPTIONS = [
  { value: 'int', label: '整型 (int)' },
  { value: 'float', label: '单精度浮点 (float)' },
  { value: 'double', label: '双精度浮点 (double)' },
  { value: 'bool', label: '布尔 (bool)' },
  { value: 'text', label: '文本 (text)' },
  { value: 'enum', label: '枚举 (enum)' },
  { value: 'struct', label: '结构体 (struct)' },
  { value: 'date', label: '时间 (date)' },
];

export const fmtTime = (v?: string | null) =>
  v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-';

export const labelOf = <T extends { value: number | string; label: string }>(
  list: T[],
  val?: number | string | null,
) => list.find((item) => item.value === val)?.label ?? (val ?? '-');
