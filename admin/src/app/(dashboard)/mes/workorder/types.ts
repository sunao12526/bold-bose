import dayjs from 'dayjs';

export interface SimpleItem {
  id: number;
  code: string;
  name: string;
  spec?: string | null;
  unit: string;
  itemOrProd: 'ITEM' | 'PRODUCT';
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
  process?: string | null;
}

export interface MesWorkOrder {
  id: number;
  code: string;
  name: string;
  productItemId: number;
  workshopId?: number | null;
  quantity: number;
  producedQuantity: number;
  qualifiedQuantity: number;
  defectQuantity: number;
  requestDate?: string | null;
  status: number; // 10=草稿, 20=生产中, 30=已完工, 40=已取消
  remark?: string | null;
  creatorId: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MesFeedback {
  id: number;
  workOrderId: number;
  workstationId?: number | null;
  userId: number;
  quantity: number;
  qualifiedQty: number;
  defectQty: number;
  status: number; // 10=待审批, 20=已审批入账
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BomExplodeRow {
  materialItemId: number;
  unit: string;
  perUnitQty: number;
  requiredQty: number;
}

export const WORK_ORDER_STATUS_OPTIONS = [
  { value: 10, label: '草稿待下达', color: 'default' },
  { value: 20, label: '生产中', color: 'processing' },
  { value: 30, label: '已完工', color: 'success' },
  { value: 40, label: '已取消', color: 'error' },
];

export const FEEDBACK_STATUS_OPTIONS = [
  { value: 10, label: '待审批', color: 'warning' },
  { value: 20, label: '已审批入账', color: 'success' },
];

export const fmtTime = (val?: string | null) =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';

export const fmtDate = (val?: string | null) =>
  val ? dayjs(val).format('YYYY-MM-DD') : '-';
