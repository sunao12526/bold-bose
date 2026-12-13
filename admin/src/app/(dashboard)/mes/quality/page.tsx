'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  MesMachinery,
  MesStatisticsSummary,
  SimpleItem,
  SimpleWorkOrder,
  SimpleWorkshop,
  SimpleWorkstation,
} from './types';
import { StatsOverview } from './StatsOverview';
import { QcTab } from './QcTab';
import { AndonTab } from './AndonTab';
import { MachineryTab } from './MachineryTab';
import { RepairTab } from './RepairTab';
import { RepairCreateModal } from './RepairCreateModal';

export default function MesQualityPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('qc');
  const [summary, setSummary] = useState<MesStatisticsSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [workshops, setWorkshops] = useState<SimpleWorkshop[]>([]);
  const [workstations, setWorkstations] = useState<SimpleWorkstation[]>([]);
  const [items, setItems] = useState<SimpleItem[]>([]);
  const [workOrders, setWorkOrders] = useState<SimpleWorkOrder[]>([]);
  const [machineries, setMachineries] = useState<MesMachinery[]>([]);
  const [machineryLoading, setMachineryLoading] = useState(false);
  const [repairModalOpen, setRepairModalOpen] = useState(false);
  const [repairDefaultMacId, setRepairDefaultMacId] = useState<number | undefined>(undefined);
  const [repairTick, setRepairTick] = useState(0);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const res = await axiosInstance.get('/mes/statistics/summary');
      setSummary(res.data || null);
    } catch (err: any) {
      message.error(err?.message || '加载 MES 统计概览失败');
    } finally {
      setSummaryLoading(false);
    }
  }, [message]);

  const loadMachineries = useCallback(async () => {
    setMachineryLoading(true);
    try {
      const res = await axiosInstance.get('/mes/machinery/list');
      setMachineries(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载设备台账失败');
    } finally {
      setMachineryLoading(false);
    }
  }, [message]);

  const loadBase = useCallback(async () => {
    try {
      const [wsRes, stRes, itemRes, woRes] = await Promise.all([
        axiosInstance.get('/mes/workshop/list'),
        axiosInstance.get('/mes/workstation/list'),
        axiosInstance.get('/mes/item/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/mes/work-order/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      setWorkshops(Array.isArray(wsRes.data) ? wsRes.data : []);
      setWorkstations(Array.isArray(stRes.data) ? stRes.data : []);
      setItems(itemRes.data?.items || []);
      setWorkOrders(woRes.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载基础关联数据失败');
    }
  }, [message]);

  useEffect(() => {
    loadSummary();
    loadMachineries();
    loadBase();
  }, [loadSummary, loadMachineries, loadBase]);

  const openRepairModal = (macId?: number) => {
    setRepairDefaultMacId(macId);
    setRepairModalOpen(true);
  };

  return (
    <div style={{ padding: 24 }}>
      <StatsOverview summary={summary} loading={summaryLoading} />
      <Card title="质检、安灯与设备维保">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'qc',
              label: '质量检验单',
              children: (
                <QcTab
                  active={activeKey === 'qc'}
                  items={items}
                  workOrders={workOrders}
                  onStatsChange={loadSummary}
                />
              ),
            },
            {
              key: 'andon',
              label: '产线安灯呼叫',
              children: (
                <AndonTab
                  active={activeKey === 'andon'}
                  workstations={workstations}
                  workOrders={workOrders}
                  onStatsChange={loadSummary}
                />
              ),
            },
            {
              key: 'machinery',
              label: '设备台账管理',
              children: (
                <MachineryTab
                  machineries={machineries}
                  loading={machineryLoading}
                  workshops={workshops}
                  onRefresh={() => {
                    loadMachineries();
                    loadSummary();
                  }}
                  onQuickRepair={openRepairModal}
                />
              ),
            },
            {
              key: 'repair',
              label: '设备维修工单',
              children: (
                <RepairTab
                  active={activeKey === 'repair'}
                  refreshTick={repairTick}
                  machineries={machineries}
                  onOpenCreateRepair={() => openRepairModal(undefined)}
                  onMachineryChanged={() => {
                    loadMachineries();
                    loadSummary();
                  }}
                />
              ),
            },
          ]}
        />
      </Card>
      <RepairCreateModal
        open={repairModalOpen}
        defaultMachineryId={repairDefaultMacId}
        machineries={machineries}
        onClose={() => setRepairModalOpen(false)}
        onSuccess={() => {
          setRepairTick((t) => t + 1);
          loadMachineries();
          loadSummary();
        }}
      />
    </div>
  );
}
