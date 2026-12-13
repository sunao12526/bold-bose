'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Descriptions, Drawer, Empty, Spin, Table, Tabs, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  DEVICE_STATE_OPTIONS,
  IotDevice,
  IotDeviceMessage,
  MESSAGE_TYPE_OPTIONS,
  SimpleThingModel,
  fmtTime,
} from './types';
import { DeviceDebugForms } from './DeviceDebugForms';

interface Props {
  deviceId: number | null;
  productName?: string;
  groupName?: string;
  onClose: () => void;
  onChanged: () => void;
}

export const DeviceShadowDrawer: React.FC<Props> = ({ deviceId, productName, groupName, onClose, onChanged }) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [device, setDevice] = useState<IotDevice | null>(null);
  const [thingModels, setThingModels] = useState<SimpleThingModel[]>([]);
  const [messages, setMessages] = useState<IotDeviceMessage[]>([]);

  const loadDetail = useCallback(async () => {
    if (!deviceId) return;
    setLoading(true);
    try {
      const devRes = await axiosInstance.get(`/iot/device/${deviceId}`);
      const dev: IotDevice = devRes.data;
      setDevice(dev);
      const [tmRes, msgRes] = await Promise.all([
        axiosInstance.get('/iot/thing-model/page', { params: { productId: dev.productId, page: 1, pageSize: 100 } }),
        axiosInstance.get('/iot/device/message/page', { params: { deviceId: dev.id, page: 1, pageSize: 20 } }),
      ]);
      setThingModels(tmRes.data?.items || []);
      setMessages(msgRes.data?.items || []);
    } catch (err: any) {
      message.error(err?.message || '加载设备详情与影子失败');
    } finally {
      setLoading(false);
    }
  }, [deviceId, message]);

  useEffect(() => {
    if (deviceId) loadDetail();
    else setDevice(null);
  }, [deviceId, loadDetail]);

  const shadowRows = useMemo(() => {
    if (!device?.shadow || typeof device.shadow !== 'object') return [];
    const tmMap = new Map<string, SimpleThingModel>();
    thingModels.forEach((m) => tmMap.set(m.identifier, m));
    return Object.entries(device.shadow)
      .filter(([k]) => k !== '_updatedAt')
      .map(([key, val]) => {
        const tm = tmMap.get(key);
        return {
          key,
          name: tm?.name || '-',
          value: typeof val === 'object' ? JSON.stringify(val) : String(val),
          unit: tm?.property?.unit || '-',
          updatedAt: device.shadow?._updatedAt ? fmtTime(device.shadow._updatedAt) : '-',
        };
      });
  }, [device, thingModels]);

  const msgColumns: ColumnsType<IotDeviceMessage> = [
    { title: '方向', dataIndex: 'upstream', width: 70, render: (u: boolean) => <Tag color={u ? 'cyan' : 'geekblue'}>{u ? '上行' : '下行'}</Tag> },
    {
      title: '类型',
      dataIndex: 'type',
      width: 90,
      render: (t: string) => {
        const meta = MESSAGE_TYPE_OPTIONS.find((o) => o.value === t);
        return <Tag color={meta?.color || 'default'}>{meta?.label || t}</Tag>;
      },
    },
    { title: '方法', dataIndex: 'method', width: 170, ellipsis: true, render: (v: string) => <Typography.Text code>{v}</Typography.Text> },
    { title: '参数', dataIndex: 'params', ellipsis: true, render: (v: any) => (v ? JSON.stringify(v) : '-') },
    { title: '时间', dataIndex: 'createdAt', width: 155, render: fmtTime },
  ];

  const stateMeta = DEVICE_STATE_OPTIONS.find((o) => o.value === device?.state);

  return (
    <Drawer
      forceRender
      title={device ? `设备详情与影子 - ${device.deviceName}` : '设备详情与影子'}
      open={!!deviceId}
      width={860}
      onClose={onClose}
      extra={<Button icon={<ReloadOutlined />} onClick={loadDetail}>刷新</Button>}
    >
      <Spin spinning={loading}>
        {!device ? (
          <Empty description="请选择设备" />
        ) : (
          <Tabs
            items={[
              {
                key: 'shadow',
                label: '详情与属性影子',
                children: (
                  <>
                    <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
                      <Descriptions.Item label="设备标识">{device.deviceName}</Descriptions.Item>
                      <Descriptions.Item label="设备备注">{device.nickname || '-'}</Descriptions.Item>
                      <Descriptions.Item label="所属产品">{productName || `#${device.productId}`}</Descriptions.Item>
                      <Descriptions.Item label="所属分组">{groupName || '未分组'}</Descriptions.Item>
                      <Descriptions.Item label="ProductKey"><Typography.Text code copyable>{device.productKey}</Typography.Text></Descriptions.Item>
                      <Descriptions.Item label="DeviceSecret"><Typography.Text code copyable>{device.deviceSecret}</Typography.Text></Descriptions.Item>
                      <Descriptions.Item label="在线状态"><Tag color={stateMeta?.color}>{stateMeta?.label ?? device.state}</Tag></Descriptions.Item>
                      <Descriptions.Item label="经纬度">{device.longitude != null && device.latitude != null ? `${device.longitude}, ${device.latitude}` : '-'}</Descriptions.Item>
                      <Descriptions.Item label="最近上线">{fmtTime(device.onlineTime)}</Descriptions.Item>
                      <Descriptions.Item label="最近离线">{fmtTime(device.offlineTime)}</Descriptions.Item>
                    </Descriptions>
                    <Typography.Title level={5}>设备属性影子（最新上报值）</Typography.Title>
                    <Table
                      rowKey="key"
                      size="small"
                      pagination={false}
                      dataSource={shadowRows}
                      locale={{ emptyText: '暂无已上报属性影子，可在“属性上报与指令下发”页签模拟上报' }}
                      columns={[
                        { title: '属性标识符', dataIndex: 'key', render: (v: string) => <Typography.Text code>{v}</Typography.Text> },
                        { title: '物模型名称', dataIndex: 'name' },
                        { title: '最新上报值', dataIndex: 'value', render: (v: string) => <b>{v}</b> },
                        { title: '单位', dataIndex: 'unit', width: 80 },
                        { title: '影子更新时间', dataIndex: 'updatedAt', width: 165 },
                      ]}
                    />
                  </>
                ),
              },
              {
                key: 'debug',
                label: '属性上报与指令下发',
                children: (
                  <DeviceDebugForms
                    device={device}
                    thingModels={thingModels}
                    onAfterAction={() => { loadDetail(); onChanged(); }}
                  />
                ),
              },
              {
                key: 'messages',
                label: `设备通信日志 (${messages.length})`,
                children: <Table rowKey="id" size="small" columns={msgColumns} dataSource={messages} pagination={false} scroll={{ x: 680 }} />,
              },
            ]}
          />
        )}
      </Spin>
    </Drawer>
  );
};
