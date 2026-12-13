'use client';

import React from 'react';
import { Button, DatePicker, Select, Space } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { FmsAccountSet, VOUCHER_STATUS_MAP } from '../account/types';

dayjs.extend(customParseFormat);

interface Props {
  accountSets: FmsAccountSet[];
  accountSetId?: number;
  period?: string;
  status?: number;
  loading: boolean;
  onAccountSetChange: (id: number) => void;
  onPeriodChange: (period?: string) => void;
  onStatusChange: (status?: number) => void;
  onReset: () => void;
  onRefresh: () => void;
  onCreate: () => void;
}

const STATUS_OPTIONS = Object.entries(VOUCHER_STATUS_MAP).map(([key, meta]) => ({
  value: Number(key),
  label: meta.label,
}));

export const VoucherFilterBar: React.FC<Props> = ({
  accountSets,
  accountSetId,
  period,
  status,
  loading,
  onAccountSetChange,
  onPeriodChange,
  onStatusChange,
  onReset,
  onRefresh,
  onCreate,
}) => {
  const periodVal = period ? dayjs(period, 'YYYY-MM') : null;

  return (
    <div
      style={{
        marginBottom: 16,
        display: 'flex',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
      }}
    >
      <Space wrap>
        <Select
          style={{ width: 220 }}
          placeholder="选择财务账套"
          value={accountSetId}
          onChange={onAccountSetChange}
          options={accountSets.map((s) => ({
            value: s.id,
            label: `${s.name}（${s.currentPeriod}）`,
          }))}
        />
        <DatePicker
          picker="month"
          format="YYYY-MM"
          allowClear
          placeholder="筛选会计期间"
          value={periodVal && periodVal.isValid() ? periodVal : null}
          onChange={(d) => onPeriodChange(d ? d.format('YYYY-MM') : undefined)}
        />
        <Select
          allowClear
          style={{ width: 130 }}
          placeholder="凭证状态"
          value={status}
          onChange={(val) => onStatusChange(val)}
          options={STATUS_OPTIONS}
        />
        <Button onClick={onReset}>重置</Button>
      </Space>

      <Space>
        <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={loading}>
          刷新
        </Button>
        <Button type="primary" icon={<PlusOutlined />} disabled={!accountSetId} onClick={onCreate}>
          录入凭证
        </Button>
      </Space>
    </div>
  );
};
