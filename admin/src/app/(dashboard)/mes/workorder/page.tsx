'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { MesWorkOrder, SimpleItem, SimpleWorkshop, SimpleWorkstation } from './types';
import { WorkOrderTab } from './WorkOrderTab';
import { FeedbackTab } from './FeedbackTab';
import { FeedbackModal } from './FeedbackModal';

export default function MesWorkOrderPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('order');
  const [items, setItems] = useState<SimpleItem[]>([]);
  const [workshops, setWorkshops] = useState<SimpleWorkshop[]>([]);
  const [workstations, setWorkstations] = useState<SimpleWorkstation[]>([]);
  const [workOrders, setWorkOrders] = useState<MesWorkOrder[]>([]);
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<number | undefined>(undefined);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackDefaultOrderId, setFeedbackDefaultOrderId] = useState<number | undefined>(undefined);
  const [orderTick, setOrderTick] = useState(0);
  const [feedbackTick, setFeedbackTick] = useState(0);

  const loadOrdersList = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/mes/work-order/page', {
        params: { page: 1, pageSize: 100 },
      });
      setWorkOrders(res.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载工单选项失败');
    }
  }, [message]);

  const loadBase = useCallback(async () => {
    try {
      const [itemRes, wsRes, stRes, woRes] = await Promise.all([
        axiosInstance.get('/mes/item/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/mes/workshop/list'),
        axiosInstance.get('/mes/workstation/list'),
        axiosInstance.get('/mes/work-order/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      setItems(itemRes.data?.items || []);
      setWorkshops(Array.isArray(wsRes.data) ? wsRes.data : []);
      setWorkstations(Array.isArray(stRes.data) ? stRes.data : []);
      setWorkOrders(woRes.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载 MES 基础数据失败');
    }
  }, [message]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  const openFeedbackModal = (woId?: number) => {
    const matched = woId ? workOrders.find((w) => w.id === woId && w.status === 20) : undefined;
    setFeedbackDefaultOrderId(matched?.id);
    setFeedbackModalOpen(true);
  };

  return (
    <div style={{ padding: 24 }}>
      <Card title="生产工单与报工">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'order',
              label: '生产工单管理',
              children: (
                <WorkOrderTab
                  active={activeKey === 'order'}
                  refreshTick={orderTick}
                  items={items}
                  workshops={workshops}
                  onDataChange={loadOrdersList}
                  onQuickFeedback={openFeedbackModal}
                  onViewFeedbacks={(id) => {
                    setSelectedWorkOrderId(id);
                    setActiveKey('feedback');
                  }}
                />
              ),
            },
            {
              key: 'feedback',
              label: '生产报工记录',
              children: (
                <FeedbackTab
                  active={activeKey === 'feedback'}
                  refreshTick={feedbackTick}
                  selectedWorkOrderId={selectedWorkOrderId}
                  onSelectWorkOrderId={setSelectedWorkOrderId}
                  workOrders={workOrders}
                  workstations={workstations}
                  onOpenFeedbackModal={openFeedbackModal}
                  onWorkOrderUpdated={() => {
                    loadOrdersList();
                    setOrderTick((t) => t + 1);
                  }}
                />
              ),
            },
          ]}
        />
      </Card>
      <FeedbackModal
        open={feedbackModalOpen}
        defaultWorkOrderId={feedbackDefaultOrderId}
        workOrders={workOrders}
        workstations={workstations}
        onClose={() => setFeedbackModalOpen(false)}
        onSuccess={() => {
          setFeedbackTick((t) => t + 1);
          loadOrdersList();
        }}
      />
    </div>
  );
}
