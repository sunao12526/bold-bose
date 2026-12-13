'use client';

import React, { useEffect, useState } from 'react';
import { App, Descriptions, Form, InputNumber, Modal } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { OaVehicle, OaVehicleApply } from './types';

interface Props {
  apply: OaVehicleApply | null;
  vehicle?: OaVehicle;
  onClose: () => void;
  onSuccess: () => void;
}

export const VehicleReturnModal: React.FC<Props> = ({ apply, vehicle, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!apply) return;
    form.resetFields();
    form.setFieldsValue({
      returnMileage: vehicle?.mileage ?? 0,
    });
  }, [apply, vehicle, form]);

  const handleOk = async () => {
    if (!apply) return;
    try {
      const values = await form.validateFields();
      const mileage = Math.round(Number(values.returnMileage ?? 0));
      if (vehicle && mileage < vehicle.mileage) {
        message.error(`归还里程不能小于出车前里程（${vehicle.mileage} km）`);
        return;
      }
      setSaving(true);
      await axiosInstance.put(`/oa/vehicle/apply/${apply.id}/return`, {
        returnMileage: mileage,
      });
      message.success('公车已办理归还并更新里程');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '办理归还失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="公车归还登记"
      open={Boolean(apply)}
      width={460}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      {apply && (
        <Descriptions size="small" column={1} bordered style={{ marginBottom: 16 }}>
          <Descriptions.Item label="车牌 / 型号">
            {vehicle ? `${vehicle.plateNumber} (${vehicle.brand})` : `车辆 #${apply.vehicleId}`}
          </Descriptions.Item>
          <Descriptions.Item label="出车前里程">
            {vehicle ? `${vehicle.mileage} km` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="出行目的地">{apply.destination}</Descriptions.Item>
        </Descriptions>
      )}
      <Form form={form} layout="vertical">
        <Form.Item
          name="returnMileage"
          label="归还时仪表盘总里程（整数）"
          rules={[{ required: true, message: '请输入归还里程' }]}
        >
          <InputNumber min={0} precision={0} style={{ width: '100%' }} addonAfter="km" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
