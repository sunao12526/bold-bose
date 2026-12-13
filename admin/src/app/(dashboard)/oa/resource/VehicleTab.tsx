'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Card, Popconfirm, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CarOutlined, CheckOutlined, CloseOutlined, PlusOutlined, ReloadOutlined, RollbackOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  formatDateTime,
  getUserDisplay,
  OaVehicle,
  OaVehicleApply,
  SimpleUser,
  VEHICLE_APPLY_STATUS_MAP,
  VEHICLE_STATUS_MAP,
} from './types';
import { ApplyVehicleModal, CreateVehicleModal } from './VehicleModals';
import { VehicleReturnModal } from './VehicleReturnModal';

interface Props {
  active: boolean;
  userMap: Record<number, SimpleUser>;
  onDataChanged: () => void;
}

export const VehicleTab: React.FC<Props> = ({ active, userMap, onDataChanged }) => {
  const { message } = App.useApp();
  const [vehicles, setVehicles] = useState<OaVehicle[]>([]);
  const [applies, setApplies] = useState<OaVehicleApply[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyVehicleId, setApplyVehicleId] = useState<number | undefined>(undefined);
  const [returningApply, setReturningApply] = useState<OaVehicleApply | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, aRes] = await Promise.all([
        axiosInstance.get('/oa/vehicle/list'),
        axiosInstance.get('/oa/vehicle/apply/list'),
      ]);
      setVehicles(Array.isArray(vRes.data) ? vRes.data : []);
      setApplies(Array.isArray(aRes.data) ? aRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '获取公车及申请记录失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  const vehicleMap = useMemo(() => {
    const map: Record<number, OaVehicle> = {};
    vehicles.forEach((v) => {
      map[v.id] = v;
    });
    return map;
  }, [vehicles]);

  const handleAudit = async (id: number, approved: boolean) => {
    try {
      await axiosInstance.put(`/oa/vehicle/apply/${id}/audit`, { approved });
      message.success(approved ? '用车申请已批准' : '用车申请已驳回');
      loadData();
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '审批失败');
    }
  };

  const vehicleCols: ColumnsType<OaVehicle> = [
    { title: '车牌号', dataIndex: 'plateNumber', width: 130 },
    { title: '品牌型号', dataIndex: 'brand', width: 180 },
    { title: '座位数', dataIndex: 'seats', width: 90, render: (v: number) => `${v} 座` },
    { title: '当前里程', dataIndex: 'mileage', width: 120, render: (v: number) => `${v.toLocaleString()} km` },
    {
      title: '车辆状态',
      dataIndex: 'status',
      width: 100,
      render: (s: number) => {
        const meta = VEHICLE_STATUS_MAP[s] || { label: `状态 ${s}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, r) => (
        <Button type="link" size="small" icon={<CarOutlined />} onClick={() => { setApplyVehicleId(r.id); setApplyOpen(true); }}>
          申请用车
        </Button>
      ),
    },
  ];

  const applyCols: ColumnsType<OaVehicleApply> = [
    {
      title: '车辆',
      dataIndex: 'vehicleId',
      width: 150,
      render: (id: number) => vehicleMap[id]?.plateNumber || `车辆 #${id}`,
    },
    { title: '申请人', dataIndex: 'userId', width: 130, render: (id: number) => getUserDisplay(id, userMap) },
    { title: '目的地', dataIndex: 'destination', width: 150, ellipsis: true },
    { title: '用车事由', dataIndex: 'reason', ellipsis: true },
    {
      title: '计划时段',
      key: 'time',
      width: 240,
      render: (_, r) => `${formatDateTime(r.startTime, 'MM-DD HH:mm')} ~ ${formatDateTime(r.endTime, 'MM-DD HH:mm')}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (s: number) => {
        const meta = VEHICLE_APPLY_STATUS_MAP[s] || { label: `状态 ${s}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '归还记录',
      key: 'returnInfo',
      width: 160,
      render: (_, r) => (r.returnAt ? `${r.returnMileage ?? '-'} km (${formatDateTime(r.returnAt, 'MM-DD HH:mm')})` : '-'),
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, r) => (
        <Space size={4}>
          {r.status === 10 && (
            <>
              <Popconfirm title="确认批准该用车申请？" onConfirm={() => handleAudit(r.id, true)}>
                <Button type="link" size="small" icon={<CheckOutlined />}>批准</Button>
              </Popconfirm>
              <Popconfirm title="确认驳回该用车申请？" onConfirm={() => handleAudit(r.id, false)}>
                <Button type="link" size="small" danger icon={<CloseOutlined />}>驳回</Button>
              </Popconfirm>
            </>
          )}
          {r.status === 20 && (
            <Button type="link" size="small" icon={<RollbackOutlined />} onClick={() => setReturningApply(r)}>
              归还登记
            </Button>
          )}
          {r.status !== 10 && r.status !== 20 && <span style={{ color: '#bfbfbf' }}>-</span>}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        size="small"
        title="公司车辆台账"
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>登记公车</Button>
          </Space>
        }
      >
        <Table rowKey="id" size="small" loading={loading} columns={vehicleCols} dataSource={vehicles} scroll={{ x: 740 }} pagination={{ pageSize: 5 }} />
      </Card>
      <Card
        size="small"
        title="用车申请与审批记录"
        extra={
          <Button type="primary" icon={<CarOutlined />} onClick={() => { setApplyVehicleId(undefined); setApplyOpen(true); }}>
            提交用车申请
          </Button>
        }
      >
        <Table rowKey="id" size="small" loading={loading} columns={applyCols} dataSource={applies} scroll={{ x: 1120 }} pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条申请` }} />
      </Card>

      <CreateVehicleModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={() => { loadData(); onDataChanged(); }} />
      <ApplyVehicleModal open={applyOpen} vehicles={vehicles} defaultVehicleId={applyVehicleId} onClose={() => setApplyOpen(false)} onSuccess={() => { loadData(); onDataChanged(); }} />
      <VehicleReturnModal apply={returningApply} vehicle={returningApply ? vehicleMap[returningApply.vehicleId] : undefined} onClose={() => setReturningApply(null)} onSuccess={() => { loadData(); onDataChanged(); }} />
    </Space>
  );
};
