'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Form, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  SimpleItem,
  SimpleMerchant,
  SimpleWarehouse,
  WmsOrder,
  WmsOrderType,
  yuanToFen,
} from './types';
import { OrderTableTab } from './OrderTableTab';
import { OrderCreateModal } from './OrderCreateModal';
import { OrderDetailDrawer } from './OrderDetailDrawer';

export default function WmsOrderPage() {
  const { message } = App.useApp();
  const [createForm] = Form.useForm();
  const [activeKey, setActiveKey] = useState('RECEIPT');
  const [warehouses, setWarehouses] = useState<SimpleWarehouse[]>([]);
  const [items, setItems] = useState<SimpleItem[]>([]);
  const [merchants, setMerchants] = useState<SimpleMerchant[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [lockedType, setLockedType] = useState<WmsOrderType | undefined>();
  const [saving, setSaving] = useState(false);
  const [actingId, setActingId] = useState<number | null>(null);
  const [inspectOrder, setInspectOrder] = useState<WmsOrder | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [wRes, iRes, mRes] = await Promise.all([
        axiosInstance.get('/wms/warehouse/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/wms/item/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/wms/merchant/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      setWarehouses(Array.isArray(wRes.data?.items) ? wRes.data.items : []);
      setItems(Array.isArray(iRes.data?.items) ? iRes.data.items : []);
      setMerchants(Array.isArray(mRes.data?.items) ? mRes.data.items : []);
    } catch (err: any) {
      message.error(err?.message || '加载仓库/货品/往来单位基础数据失败');
    }
  }, [message]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const openCreateModal = (presetType?: WmsOrderType) => {
    const initialType: WmsOrderType = presetType || 'RECEIPT';
    setLockedType(presetType);
    createForm.resetFields();
    createForm.setFieldsValue({
      orderType: initialType,
      bizType: 1,
      orderNo: '',
      warehouseId: warehouses[0]?.id,
      toWarehouseId: undefined,
      merchantId: undefined,
      remark: '',
      details: [
        initialType === 'CHECK'
          ? { skuCode: '', targetQuantity: 0, amountYuan: 0 }
          : { skuCode: '', quantity: 1, amountYuan: 0 },
      ],
    });
    setCreateOpen(true);
  };

  const handleCreateOk = async () => {
    try {
      const v = await createForm.validateFields();
      const isCheck = v.orderType === 'CHECK';
      const payload: Record<string, unknown> = {
        orderType: v.orderType,
        bizType: Number(v.bizType ?? 1),
        warehouseId: Number(v.warehouseId),
        toWarehouseId: v.orderType === 'MOVEMENT' ? Number(v.toWarehouseId) : null,
        merchantId: v.merchantId ?? null,
        remark: v.remark?.trim() ? v.remark.trim() : null,
        details: (v.details || []).map((d: any) => {
          const qty = isCheck ? Number(d.targetQuantity ?? 0) : Number(d.quantity ?? 0);
          return {
            itemId: Number(d.itemId),
            skuCode: d.skuCode?.trim() || '',
            quantity: qty,
            ...(isCheck ? { targetQuantity: qty } : {}),
            amount: yuanToFen(d.amountYuan),
            ...(d.remark?.trim() ? { remark: d.remark.trim() } : {}),
          };
        }),
      };
      if (v.orderNo?.trim()) payload.orderNo = v.orderNo.trim();

      setSaving(true);
      await axiosInstance.post('/wms/order', payload);
      message.success('作业单据已创建（待执行过账）');
      setCreateOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建作业单据失败');
    } finally {
      setSaving(false);
    }
  };

  const handleExecute = async (id: number) => {
    setActingId(id);
    try {
      const res = await axiosInstance.put(`/wms/order/${id}/execute`);
      message.success('单据过账成功，实时库存与流水已更新');
      setRefreshKey((k) => k + 1);
      if (inspectOrder?.id === id) {
        setInspectOrder(res.data && typeof res.data === 'object' ? res.data : { ...inspectOrder, status: 1 });
      }
    } catch (err: any) {
      message.error(err?.message || '执行过账失败');
    } finally {
      setActingId(null);
    }
  };

  const handleVoid = async (id: number) => {
    setActingId(id);
    try {
      const res = await axiosInstance.put(`/wms/order/${id}/void`);
      message.success('单据已作废');
      setRefreshKey((k) => k + 1);
      if (inspectOrder?.id === id) {
        setInspectOrder(res.data && typeof res.data === 'object' ? res.data : { ...inspectOrder, status: -1 });
      }
    } catch (err: any) {
      message.error(err?.message || '作废单据失败');
    } finally {
      setActingId(null);
    }
  };

  const renderTab = (key: string, fixedOrderType?: WmsOrderType) => (
    <OrderTableTab
      active={activeKey === key}
      fixedOrderType={fixedOrderType}
      refreshKey={refreshKey}
      actingId={actingId}
      warehouses={warehouses}
      merchants={merchants}
      onOpenCreate={openCreateModal}
      onInspect={setInspectOrder}
      onExecute={handleExecute}
      onVoid={handleVoid}
    />
  );

  return (
    <div style={{ padding: 24 }}>
      <Card title="出入移盘作业单据">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            { key: 'RECEIPT', label: '入库单', children: renderTab('RECEIPT', 'RECEIPT') },
            { key: 'SHIPMENT', label: '出库单', children: renderTab('SHIPMENT', 'SHIPMENT') },
            { key: 'MOVEMENT', label: '移库单', children: renderTab('MOVEMENT', 'MOVEMENT') },
            { key: 'CHECK', label: '盘点单', children: renderTab('CHECK', 'CHECK') },
            { key: 'ALL', label: '全部单据', children: renderTab('ALL') },
          ]}
        />
      </Card>

      <OrderCreateModal
        open={createOpen}
        saving={saving}
        lockedOrderType={lockedType}
        form={createForm}
        warehouses={warehouses}
        items={items}
        merchants={merchants}
        onCancel={() => setCreateOpen(false)}
        onOk={handleCreateOk}
      />

      <OrderDetailDrawer
        order={inspectOrder}
        warehouses={warehouses}
        items={items}
        merchants={merchants}
        actingId={actingId}
        onClose={() => setInspectOrder(null)}
        onExecute={handleExecute}
        onVoid={handleVoid}
      />
    </div>
  );
}
