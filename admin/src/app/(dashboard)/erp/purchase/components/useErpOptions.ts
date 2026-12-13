import { useCallback, useEffect, useState } from 'react';
import { axiosInstance } from '@/lib/axios';
import { fetchPageOptions, type SimpleOption } from './shared';

export type OptionKind = 'product' | 'warehouse' | 'supplier' | 'customer' | 'account';

const EMPTY: Record<OptionKind, SimpleOption[]> = {
  product: [],
  warehouse: [],
  supplier: [],
  customer: [],
  account: [],
};

async function loadKind(kind: OptionKind): Promise<SimpleOption[]> {
  if (kind === 'product') {
    const res = await axiosInstance.get<SimpleOption[]>('/erp/product/simple-list');
    return res.data ?? [];
  }
  if (kind === 'warehouse') {
    const res = await axiosInstance.get<SimpleOption[]>('/erp/warehouse/simple-list');
    return res.data ?? [];
  }
  return fetchPageOptions(`/erp/${kind}/page`);
}

/** 加载下拉选项（产品/仓库/供应商/客户/结算账户），任一失败不影响其它 */
export function useErpOptions(kinds: OptionKind[]) {
  const [options, setOptions] = useState<Record<OptionKind, SimpleOption[]>>(EMPTY);
  const key = kinds.join(',');

  const reload = useCallback(async () => {
    const list = key.split(',') as OptionKind[];
    const results = await Promise.all(list.map((k) => loadKind(k).catch(() => [] as SimpleOption[])));
    setOptions((prev) => {
      const next = { ...prev };
      list.forEach((k, i) => {
        next[k] = results[i];
      });
      return next;
    });
  }, [key]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { options, reload };
}
