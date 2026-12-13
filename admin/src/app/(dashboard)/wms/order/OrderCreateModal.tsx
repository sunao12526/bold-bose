'use client';

import React, { useMemo } from 'react';
import { Col, Form, Input, Modal, Row, Select } from 'antd';
import type { FormInstance } from 'antd';
import {
  BIZ_TYPE_BY_ORDER,
  MERCHANT_TYPE_LABELS,
  ORDER_TYPE_OPTIONS,
  SimpleItem,
  SimpleMerchant,
  SimpleWarehouse,
  WmsOrderType,
} from './types';
import { OrderDetailFields } from './OrderDetailFields';

interface Props {
  open: boolean;
  saving: boolean;
  lockedOrderType?: WmsOrderType;
  form: FormInstance;
  warehouses: SimpleWarehouse[];
  items: SimpleItem[];
  merchants: SimpleMerchant[];
  onCancel: () => void;
  onOk: () => void;
}

export const OrderCreateModal: React.FC<Props> = ({
  open,
  saving,
  lockedOrderType,
  form,
  warehouses,
  items,
  merchants,
  onCancel,
  onOk,
}) => {
  const orderType = (Form.useWatch('orderType', form) || lockedOrderType || 'RECEIPT') as WmsOrderType;
  const isMove = orderType === 'MOVEMENT';
  const showMerchant = orderType === 'RECEIPT' || orderType === 'SHIPMENT';

  const warehouseOpts = useMemo(
    () => warehouses.map((w) => ({ label: `${w.warehouseName}（${w.warehouseCode}）`, value: w.id })),
    [warehouses],
  );
  const merchantOpts = useMemo(
    () =>
      merchants.map((m) => ({
        label: `[${MERCHANT_TYPE_LABELS[m.merchantType] || '其他'}] ${m.merchantName}（${m.merchantCode}）`,
        value: m.id,
      })),
    [merchants],
  );
  const bizTypeOpts = BIZ_TYPE_BY_ORDER[orderType] || BIZ_TYPE_BY_ORDER.RECEIPT;

  const handleOrderTypeChange = (nextType: WmsOrderType) => {
    form.setFieldsValue({
      bizType: 1,
      toWarehouseId: undefined,
      merchantId: nextType === 'RECEIPT' || nextType === 'SHIPMENT' ? form.getFieldValue('merchantId') : undefined,
      details: [
        nextType === 'CHECK'
          ? { skuCode: '', targetQuantity: 0, amountYuan: 0 }
          : { skuCode: '', quantity: 1, amountYuan: 0 },
      ],
    });
  };

  return (
    <Modal
      forceRender
      width={920}
      title="新建 WMS 作业单据"
      open={open}
      onCancel={onCancel}
      onOk={onOk}
      confirmLoading={saving}
      okText="提交单据"
    >
      <Form form={form} layout="vertical">
        <Row gutter={12}>
          <Col span={8}>
            <Form.Item name="orderType" label="单据类型" rules={[{ required: true, message: '请选择单据类型' }]}>
              <Select
                options={ORDER_TYPE_OPTIONS}
                disabled={Boolean(lockedOrderType)}
                onChange={handleOrderTypeChange}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="bizType" label="业务类型" rules={[{ required: true, message: '请选择业务类型' }]}>
              <Select options={bizTypeOpts} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="orderNo" label="单据编号（留空自动生成）" rules={[{ max: 64, message: '最长 64 个字符' }]}>
              <Input placeholder="留空自动生成" />
            </Form.Item>
          </Col>
          <Col span={isMove || showMerchant ? 12 : 24}>
            <Form.Item
              name="warehouseId"
              label={isMove ? '源仓库（调出仓）' : orderType === 'CHECK' ? '盘点仓库' : '作业仓库'}
              rules={[{ required: true, message: '请选择仓库' }]}
            >
              <Select showSearch optionFilterProp="label" placeholder="选择仓库" options={warehouseOpts} />
            </Form.Item>
          </Col>
          {isMove && (
            <Col span={12}>
              <Form.Item
                name="toWarehouseId"
                label="目标仓库（调入仓）"
                dependencies={['warehouseId']}
                rules={[
                  { required: true, message: '移库单必须指定目标仓库' },
                  ({ getFieldValue }) => ({
                    validator(_, val) {
                      if (val && val === getFieldValue('warehouseId')) {
                        return Promise.reject(new Error('目标仓库不能与源仓库相同'));
                      }
                      return Promise.resolve();
                    },
                  }),
                ]}
              >
                <Select showSearch optionFilterProp="label" placeholder="选择目标仓库" options={warehouseOpts} />
              </Form.Item>
            </Col>
          )}
          {showMerchant && (
            <Col span={12}>
              <Form.Item name="merchantId" label="往来单位（选填）">
                <Select allowClear showSearch optionFilterProp="label" placeholder="选择供应商 / 客户 / 承运商" options={merchantOpts} />
              </Form.Item>
            </Col>
          )}
        </Row>

        <OrderDetailFields form={form} orderType={orderType} items={items} />

        <Form.Item name="remark" label="单据备注" rules={[{ max: 500, message: '最长 500 个字符' }]}>
          <Input.TextArea rows={2} maxLength={500} placeholder="选填单据说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
