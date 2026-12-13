'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { IotOtaFirmware, SimpleProduct } from './types';
import { FirmwareTab } from './FirmwareTab';
import { OtaTaskTab } from './OtaTaskTab';

export default function IotOtaPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('firmware');
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [firmwares, setFirmwares] = useState<IotOtaFirmware[]>([]);
  const [presetFirmwareId, setPresetFirmwareId] = useState<number | null>(null);

  const loadBase = useCallback(async () => {
    try {
      const [pRes, fRes] = await Promise.all([
        axiosInstance.get('/iot/product/page', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/iot/ota/firmware/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      setProducts(pRes.data?.items || []);
      setFirmwares(fRes.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载产品或固件选项失败');
    }
  }, [message]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  const handleQuickCreateTask = (firmwareId: number) => {
    setPresetFirmwareId(firmwareId);
    setActiveKey('task');
  };

  return (
    <div style={{ padding: 24 }}>
      <Card title="OTA 固件与升级任务">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'firmware',
              label: '固件版本管理',
              children: (
                <FirmwareTab
                  active={activeKey === 'firmware'}
                  products={products}
                  onChanged={loadBase}
                  onQuickCreateTask={handleQuickCreateTask}
                />
              ),
            },
            {
              key: 'task',
              label: 'OTA 升级任务',
              children: (
                <OtaTaskTab
                  active={activeKey === 'task'}
                  products={products}
                  firmwares={firmwares}
                  presetFirmwareId={presetFirmwareId}
                  onClearPreset={() => setPresetFirmwareId(null)}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
