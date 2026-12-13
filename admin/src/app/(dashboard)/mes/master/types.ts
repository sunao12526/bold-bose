import dayjs from 'dayjs';

export type CommonStatus = 'ENABLE' | 'DISABLE';
export type ItemOrProd = 'ITEM' | 'PRODUCT';

export interface MesWorkshop {
  id: number;
  code: string;
  name: string;
  area?: number | null;
  chargeBy?: string | null;
  status: CommonStatus;
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MesWorkstation {
  id: number;
  code: string;
  name: string;
  workshopId: number;
  process?: string | null;
  status: CommonStatus;
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MesItem {
  id: number;
  code: string;
  name: string;
  spec?: string | null;
  unit: string;
  itemOrProd: ItemOrProd;
  status: CommonStatus;
  remark?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MesProductBom {
  id: number;
  productItemId: number;
  materialItemId: number;
  quantity: number;
  unit: string;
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

export const COMMON_STATUS_OPTIONS = [
  { value: 'ENABLE' as CommonStatus, label: '启用', color: 'success' },
  { value: 'DISABLE' as CommonStatus, label: '停用', color: 'default' },
];

export const ITEM_OR_PROD_OPTIONS = [
  { value: 'ITEM' as ItemOrProd, label: '物料', color: 'blue' },
  { value: 'PRODUCT' as ItemOrProd, label: '成品/产品', color: 'purple' },
];

export const fmtTime = (val?: string | null) =>
  val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-';
