import dayjs from 'dayjs';

export type QcType = 'IQC' | 'IPQC' | 'OQC';

export interface MesStatisticsSummary {
  workOrderTotal: number;
  producingOrderCount: number;
  completedOrderCount: number;
  machineryTotal: number;
  pendingAndonCount: number;
  qcTotal: number;
  qcPassRate: number;
}

export interface SimpleItem {
  id: number;
  code: string;
  name: string;
  spec?: string | null;
}

export interface SimpleWorkshop {
  id: number;
  code: string;
  name: string;
}

export interface SimpleWorkstation {
  id: number;
  code: string;
  name: string;
  workshopId: number;
}

export interface SimpleWorkOrder {
  id: number;
  code: string;
  name: string;
  productItemId: number;
  status: number;
}

export interface MesQcRecord {
  id: number;
  code: string;
  qcType: QcType;
  workOrderId?: number | null;
  itemId: number;
  checkQty: number;
  qualifiedQty: number;
  defectQty: number;
  passRate: number;
  result: number; // 1=合格, 2=不合格
  inspectorId: number;
  remark?: string | null;
  createdAt?: string;
}

export interface MesAndonRecord {
  id: number;
  workstationId: number;
  workOrderId?: number | null;
  reason: string;
  level: number; // 1=普通, 2=紧急, 3=停线
  status: number; // 0=待响应, 1=已处理
  reporterId: number;
  handlerId?: number | null;
  handleRemark?: string | null;
  handleTime?: string | null;
  createdAt?: string;
}

export interface MesMachinery {
  id: number;
  code: string;
  name: string;
  brand?: string | null;
  spec?: string | null;
  workshopId?: number | null;
  status: number; // 1=运行/空闲, 2=停机, 3=维修中
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MesDvRepair {
  id: number;
  code: string;
  machineryId: number;
  faultDesc: string;
  status: number; // 10=报修待修, 20=维修完成
  reporterId: number;
  finishTime?: string | null;
  result?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const QC_TYPE_OPTIONS = [
  { value: 'IQC' as QcType, label: 'IQC 来料检验', color: 'cyan' },
  { value: 'IPQC' as QcType, label: 'IPQC 过程检验', color: 'blue' },
  { value: 'OQC' as QcType, label: 'OQC 出货检验', color: 'purple' },
];

export const ANDON_LEVEL_OPTIONS = [
  { value: 1, label: '普通', color: 'blue' },
  { value: 2, label: '紧急', color: 'orange' },
  { value: 3, label: '停线', color: 'red' },
];

export const ANDON_STATUS_OPTIONS = [
  { value: 0, label: '待响应', color: 'error' },
  { value: 1, label: '已处理', color: 'success' },
];

export const MACHINERY_STATUS_OPTIONS = [
  { value: 1, label: '运行/空闲', color: 'success' },
  { value: 2, label: '停机', color: 'default' },
  { value: 3, label: '维修中', color: 'warning' },
];

export const REPAIR_STATUS_OPTIONS = [
  { value: 10, label: '报修待修', color: 'warning' },
  { value: 20, label: '维修完成', color: 'success' },
];

export const fmtTime = (val?: string | null) =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';
