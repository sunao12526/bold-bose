'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Input, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  MesDvRepair,
  MesMachinery,
  REPAIR_STATUS_OPTIONS,
  fmtTime,
} from './types';
import { RepairFinishModal } from './RepairFinishModal';

interface Props {
  active: boolean;
  refreshTick: number;
  machineries: MesMachinery[];
  onOpenCreateRepair: () => void;
  onMachineryChanged: () => void;
}

export const RepairTab: React.FC<Props> = ({
  active,
  refreshTick,
  machineries,
  onOpenCreateRepair,
  onMachineryChanged,
}) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<MesDvRepair[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);
  const [finishing, setFinishing] = useState<MesDvRepair | null>(null);

  const macMap = useMemo(() => new Map(machineries.map((m) => [m.id, m])), [machineries]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/mes/repair/list');
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载设备维修工单失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, refreshTick, loadData]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((r) => {
      if (statusFilter !== undefined && r.status !== statusFilter) return false;
      if (!q) return true;
      const mac = macMap.get(r.machineryId);
      return (
        r.code.toLowerCase().includes(q) ||
        r.faultDesc.toLowerCase().includes(q) ||
        (mac?.name || '').toLowerCase().includes(q) ||
        (mac?.code || '').toLowerCase().includes(q)
      );
    });
  }, [items, keyword, statusFilter, macMap]);

  const columns: ColumnsType<MesDvRepair> = [
    {
      title: '维修单号',
      dataIndex: 'code',
      width: 170,
      render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
    },
    {
      title: '故障设备',
      dataIndex: 'machineryId',
      width: 180,
      ellipsis: true,
      render: (id: number) => {
        const mac = macMap.get(id);
        return mac ? <b>{`${mac.name} (${mac.code})`}</b> : `设备 #${id}`;
      },
    },
    { title: '故障现象描述', dataIndex: 'faultDesc', width: 220, ellipsis: true },
    {
      title: '维修状态',
      dataIndex: 'status',
      width: 105,
      render: (s: number) => {
        const meta = REPAIR_STATUS_OPTIONS.find((o) => o.value === s);
        return <Tag color={meta?.color || 'default'}>{meta?.label ?? s}</Tag>;
      },
    },
    {
      title: '维修结果',
      dataIndex: 'result',
      width: 200,
      ellipsis: true,
      render: (v?: string | null) => v || '-',
    },
    { title: '报修人ID', dataIndex: 'reporterId', width: 90 },
    { title: '报修时间', dataIndex: 'createdAt', width: 165, render: fmtTime },
    { title: '完工时间', dataIndex: 'finishTime', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, r) =>
        r.status === 10 ? (
          <Button
            type="link"
            size="small"
            icon={<CheckCircleOutlined />}
            onClick={() => setFinishing(r)}
          >
            完工验收
          </Button>
        ) : (
          <Typography.Text type="secondary">已完结</Typography.Text>
        ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Space wrap>
          <Input.Search
            allowClear
            style={{ width: 240 }}
            placeholder="搜索维修单号 / 设备 / 故障"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Select
            allowClear
            style={{ width: 145 }}
            placeholder="维修状态"
            value={statusFilter}
            onChange={setStatusFilter}
            options={REPAIR_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
          />
        </Space>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={onOpenCreateRepair}>
            设备报修
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        columns={columns}
        dataSource={filtered}
        scroll={{ x: 1420 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
      />
      <RepairFinishModal
        open={Boolean(finishing)}
        record={finishing}
        machineryName={finishing ? macMap.get(finishing.machineryId)?.name : undefined}
        onClose={() => setFinishing(null)}
        onSuccess={() => {
          loadData();
          onMachineryChanged();
        }}
      />
    </>
  );
};
