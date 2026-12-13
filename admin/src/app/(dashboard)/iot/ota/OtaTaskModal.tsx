'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Form, Input, Modal, Radio, Select } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { DEVICE_SCOPE_OPTIONS, IotOtaFirmware, SimpleDevice } from './types';

interface Props {
  open: boolean;
  firmwares: IotOtaFirmware[];
  defaultFirmwareId?: number | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const OtaTaskModal: React.FC<Props> = ({ open, firmwares, defaultFirmwareId, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [devices, setDevices] = useState<SimpleDevice[]>([]);
  const [loadingDevices, setLoadingDevices] = useState(false);

  const watchedFirmwareId = Form.useWatch('firmwareId', form);
  const watchedScope = Form.useWatch('deviceScope', form);

  const selectedFirmware = useMemo(
    () => firmwares.find((f) => f.id === watchedFirmwareId) || null,
    [firmwares, watchedFirmwareId],
  );

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      firmwareId: defaultFirmwareId ?? undefined,
      deviceScope: 1,
      deviceIds: [],
    });
  }, [open, defaultFirmwareId, form]);

  useEffect(() => {
    if (!open || !selectedFirmware) {
      setDevices([]);
      return;
    }
    let cancelled = false;
    setLoadingDevices(true);
    axiosInstance
      .get('/iot/device/page', { params: { productId: selectedFirmware.productId, page: 1, pageSize: 100 } })
      .then((res) => {
        if (!cancelled) setDevices(res.data?.items || []);
      })
      .catch(() => {
        if (!cancelled) setDevices([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDevices(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, selectedFirmware]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const scope = values.deviceScope ?? 1;
      const payload = {
        name: values.name.trim(),
        firmwareId: Number(values.firmwareId),
        deviceScope: scope,
        deviceIds: scope === 2 ? (values.deviceIds || []).map(Number) : [],
      };
      setSaving(true);
      await axiosInstance.post('/iot/ota/task', payload);
      message.success('OTA 升级任务已创建并下发');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '创建升级任务失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="创建 OTA 升级任务"
      open={open}
      width={560}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="任务名称" rules={[{ required: true, message: '请输入任务名称' }, { max: 128, message: '最多 128 个字符' }]}>
          <Input placeholder="例如：温湿度设备 v1.2.0 灰度升级" />
        </Form.Item>
        <Form.Item name="firmwareId" label="目标固件版本" rules={[{ required: true, message: '请选择目标固件' }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择已登记的 OTA 固件"
            onChange={() => form.setFieldValue('deviceIds', [])}
            options={firmwares.map((f) => ({ value: f.id, label: `${f.name} (${f.version})` }))}
          />
        </Form.Item>
        <Form.Item name="deviceScope" label="升级设备范围">
          <Radio.Group options={DEVICE_SCOPE_OPTIONS} />
        </Form.Item>
        {watchedScope === 2 && (
          <Form.Item
            name="deviceIds"
            label="选择指定设备"
            rules={[{ required: true, type: 'array', min: 1, message: '请至少选择一台设备' }]}
            extra={selectedFirmware ? `当前固件适用产品下共有 ${devices.length} 台可选设备` : '请先选择目标固件'}
          >
            <Select
              mode="multiple"
              loading={loadingDevices}
              showSearch
              optionFilterProp="label"
              placeholder="请选择要升级的设备"
              options={devices.map((d) => ({ value: d.id, label: `${d.deviceName}${d.nickname ? ` (${d.nickname})` : ''}` }))}
            />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
