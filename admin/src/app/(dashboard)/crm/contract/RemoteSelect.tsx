'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import type { SimpleOption } from './types';

interface Props {
  /** 分页接口地址，如 /crm/customer/page */
  url: string;
  /** 附加查询参数（如 customerId） */
  extraParams?: Record<string, unknown>;
  /** 为 true 时按名称远程搜索 */
  searchable?: boolean;
  placeholder?: string;
  value?: number | null;
  onChange?: (v: number | null | undefined) => void;
  disabled?: boolean;
  style?: React.CSSProperties;
}

/** 通用远程下拉：从后端分页接口加载 {id, name} 选项 */
export const RemoteSelect: React.FC<Props> = ({
  url,
  extraParams,
  searchable = true,
  placeholder,
  value,
  onChange,
  disabled,
  style,
}) => {
  const [options, setOptions] = useState<SimpleOption[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const extraKey = JSON.stringify(extraParams ?? {});

  const load = useCallback(
    async (keyword?: string) => {
      setLoading(true);
      try {
        const params: Record<string, unknown> = { page: 1, pageSize: 50, ...(JSON.parse(extraKey) as object) };
        if (keyword?.trim()) params.name = keyword.trim();
        const res = await axiosInstance.get<{ items: SimpleOption[] }>(url, { params });
        const items = Array.isArray(res.data?.items) ? res.data.items : [];
        setOptions(items.map((i) => ({ id: i.id, name: i.name })));
      } catch {
        setOptions([]);
      } finally {
        setLoading(false);
      }
    },
    [url, extraKey],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <Select
      showSearch={searchable}
      allowClear
      filterOption={false}
      loading={loading}
      disabled={disabled}
      placeholder={placeholder}
      style={style}
      value={value ?? undefined}
      onChange={(v) => onChange?.(v as number | undefined)}
      onSearch={(kw) => {
        if (!searchable) return;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => load(kw), 300);
      }}
      onOpenChange={(open) => {
        if (open) load();
      }}
      options={options.map((o) => ({ value: o.id, label: `${o.name}（#${o.id}）` }))}
    />
  );
};
