'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Select, message } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

/** CRM 前半部分页面（线索/客户/联系人/商机）共享的常量与工具 */

/** 客户/线索级别（后端为 Int，无字典表，前端约定） */
export const LEVEL_OPTIONS = [
  { value: 1, label: 'A（重点客户）', color: 'red' },
  { value: 2, label: 'B（普通客户）', color: 'orange' },
  { value: 3, label: 'C（非优先客户）', color: 'default' },
];

/** 客户/线索来源（后端为 Int，无字典表，前端约定） */
export const SOURCE_OPTIONS = [
  { value: 1, label: '促销活动' },
  { value: 2, label: '搜索引擎' },
  { value: 3, label: '广告投放' },
  { value: 4, label: '转介绍' },
  { value: 5, label: '线上注册' },
  { value: 6, label: '线上咨询' },
  { value: 7, label: '预约上门' },
  { value: 8, label: '陌生拜访' },
  { value: 9, label: '电话咨询' },
  { value: 10, label: '邮件咨询' },
];

/** 跟进记录业务类型 bizType：1=线索, 2=客户, 3=联系人, 4=商机, 5=合同 */
export const BIZ_TYPE = { CLUE: 1, CUSTOMER: 2, CONTACT: 3, BUSINESS: 4, CONTRACT: 5 } as const;

/** 跟进方式 type：1=电话, 2=微信, 3=上门拜访 */
export const FOLLOW_TYPE_OPTIONS = [
  { value: 1, label: '电话' },
  { value: 2, label: '微信' },
  { value: 3, label: '上门拜访' },
];

export const levelLabel = (v?: number | null) => LEVEL_OPTIONS.find((i) => i.value === v);
export const sourceLabel = (v?: number | null) => SOURCE_OPTIONS.find((i) => i.value === v)?.label;

/** 金额：后端存储单位为「分」，前端展示「元」 */
export const fmtMoney = (cents?: number | null) =>
  `¥ ${((Number(cents) || 0) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const centsToYuan = (cents?: number | null) => (Number(cents) || 0) / 100;
export const yuanToCents = (yuan?: number | null) => Math.round((Number(yuan) || 0) * 100);

export const fmtTime = (v?: string | null) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-');

/** 清理表单值：空字符串转为 null，便于后端 nullable 字段接收 */
export const cleanPayload = (values: Record<string, any>) => {
  const out: Record<string, any> = {};
  Object.entries(values).forEach(([k, v]) => {
    if (v === undefined) return;
    out[k] = v === '' ? null : v;
  });
  return out;
};

/** 通用分页列表 Hook：对接后端 GET {url}（返回 { items, total }） */
export function useCrmTable<T = any>(
  url: string,
  enabled = true,
  initialFilters: Record<string, any> = {},
) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [filters, setFiltersState] = useState<Record<string, any>>(initialFilters);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      Object.entries(filtersRef.current).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') params[k] = v;
      });
      const res = await axiosInstance.get(url, { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载数据失败');
    } finally {
      setLoading(false);
    }
  }, [url, page, pageSize]);

  useEffect(() => {
    if (enabled) reload();
  }, [enabled, reload]);

  /** 提交筛选条件并回到第 1 页 */
  const search = (f: Record<string, any>) => {
    setFiltersState(f);
    filtersRef.current = f;
    if (page === 1) reload();
    else setPage(1);
  };

  const pagination = {
    current: page,
    pageSize,
    total,
    showSizeChanger: true,
    showTotal: (t: number) => `共 ${t} 条`,
    onChange: (p: number, ps: number) => {
      setPage(p);
      setPageSize(ps);
    },
  };

  return { items, total, loading, reload, search, pagination, setPage };
}

/** 客户 ID -> 名称映射表（用于联系人、商机等列表展示关联客户名称） */
export function useCustomerNameMap() {
  const [map, setMap] = useState<Record<number, string>>({});

  useEffect(() => {
    axiosInstance
      .get('/crm/customer/page', { params: { page: 1, pageSize: 100 } })
      .then((res) => {
        const next: Record<number, string> = {};
        (res.data?.items || []).forEach((c: any) => {
          if (c?.id) next[c.id] = c.name;
        });
        setMap(next);
      })
      .catch(() => undefined);
  }, []);

  return map;
}

/** 客户选择器：远程搜索 /crm/customer/page，并回显已选客户 */
export const CustomerSelect: React.FC<{
  value?: number | null;
  onChange?: (v?: number | null) => void;
  placeholder?: string;
  allowClear?: boolean;
  style?: React.CSSProperties;
}> = ({ value, onChange, placeholder = '请选择客户（可搜索名称）', allowClear = true, style }) => {
  const [options, setOptions] = useState<{ value: number; label: string }[]>([]);
  const [fetching, setFetching] = useState(false);
  const fetchedIdsRef = useRef<Set<number>>(new Set());

  const fetchCustomers = useCallback(async (name?: string) => {
    setFetching(true);
    try {
      const res = await axiosInstance.get('/crm/customer/page', {
        params: { page: 1, pageSize: 50, ...(name ? { name } : {}) },
      });
      const list = (res.data?.items || []).map((c: any) => ({ value: c.id, label: c.name }));
      setOptions((prev) => {
        const keep = prev.filter((p) => p.value === value && !list.some((l: any) => l.value === p.value));
        return [...keep, ...list];
      });
    } catch {
      /* 忽略搜索错误 */
    } finally {
      setFetching(false);
    }
  }, [value]);

  useEffect(() => {
    fetchCustomers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 已选客户不在当前选项中时，按 ID 补充回显（每个 ID 仅补拉一次，避免重复请求）
  useEffect(() => {
    if (!value || options.some((o) => o.value === value) || fetchedIdsRef.current.has(value)) return;
    fetchedIdsRef.current.add(value);
    axiosInstance
      .get(`/crm/customer/${value}`)
      .then((res) => {
        if (res.data?.id) {
          setOptions((prev) =>
            prev.some((p) => p.value === res.data.id)
              ? prev
              : [...prev, { value: res.data.id, label: res.data.name }],
          );
        }
      })
      .catch(() => undefined);
  }, [value, options]);

  return (
    <Select
      showSearch
      filterOption={false}
      allowClear={allowClear}
      value={value ?? undefined}
      options={options}
      loading={fetching}
      placeholder={placeholder}
      style={style}
      onSearch={(v) => fetchCustomers(v)}
      onChange={(v) => onChange?.(v ?? null)}
    />
  );
};
