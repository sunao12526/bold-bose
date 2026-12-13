'use client';

import React from 'react';
import { Button, DatePicker, Form, Input, InputNumber, Modal, Select, Space } from 'antd';
import type { FormInstance } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { STOCK_ORDER_TYPES, SimpleProduct, SimpleWarehouse } from './types';

interface Props {
  open: boolean;
  editingId: number | null;
  saving: boolean;
  form: FormInstance;
  products: SimpleProduct[];
  warehouses: SimpleWarehouse[];
  onCancel: () => void;
  onOk: () => void;
}

export const StockOrderModal: React.FC<Props> = ({
  open,
  editingId,
  saving,
  form,
  products,
  warehouses,
  onCancel,
  onOk,
}) => {
  const orderType = Form.useWatch('type', form) || 'STOCK_IN';
  const isMove = orderType === 'STOCK_MOVE';
  const isCheck = orderType === 'STOCK_CHECK';

  const productOpts = products.map((p) => ({ label: `${p.name}（${p.barCode}）`, value: p.id }));
  const warehouseOpts = warehouses.map((w) => ({ label: w.name, value: w.id }));
  const defaultWhId = warehouses.find((w) => w.defaultStatus)?.id ?? warehouses[0]?.id;

  return (
    <Modal
      forceRender
      width={900}
      title={editingId ? '编辑库存单据' : '新增库存单据'}
      open={open}
      onCancel={onCancel}
      onOk={onOk}
      confirmLoading={saving}
    >
      <Form form={form} layout="vertical">
        <Space wrap style={{ display: 'flex' }} align="start">
          <Form.Item name="type" label="单据类型" style={{ width: 170 }} rules={[{ required: true, message: '请选择单据类型' }]}>
            <Select options={STOCK_ORDER_TYPES} disabled={!!editingId} />
          </Form.Item>
          <Form.Item name="no" label="单据编号（留空自动生成）" style={{ width: 210 }} rules={[{ max: 64, message: '最长 64 个字符' }]}>
            <Input placeholder="自动生成" />
          </Form.Item>
          <Form.Item name="orderTime" label="单据日期" style={{ width: 200 }} rules={[{ required: true, message: '请选择单据日期' }]}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="otherPrice" label="其它费用（元）" style={{ width: 150 }}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
        </Space>

        <Form.Item label={isCheck ? '盘点明细（数量正数为盘盈，负数为盘亏）' : '商品明细'} required>
          <Form.List
            name="items"
            rules={[{ validator: async (_, v) => { if (!v || v.length < 1) return Promise.reject(new Error('请至少添加一条明细')); } }]}
          >
            {(fields, { add, remove }, { errors }) => (
              <>
                {fields.map(({ key, name, ...rest }) => (
                  <Space key={key} wrap align="baseline" style={{ display: 'flex', marginBottom: 8 }}>
                    <Form.Item {...rest} name={[name, 'productId']} rules={[{ required: true, message: '选产品' }]} style={{ width: 210, marginBottom: 0 }}>
                      <Select showSearch optionFilterProp="label" placeholder="选择产品" options={productOpts} />
                    </Form.Item>
                    <Form.Item {...rest} name={[name, 'warehouseId']} rules={[{ required: true, message: isMove ? '选调出仓' : '选仓库' }]} style={{ width: 140, marginBottom: 0 }}>
                      <Select placeholder={isMove ? '调出仓库' : '选择仓库'} options={warehouseOpts} />
                    </Form.Item>
                    {isMove && (
                      <Form.Item
                        {...rest}
                        name={[name, 'toWarehouseId']}
                        dependencies={[['items', name, 'warehouseId']]}
                        rules={[
                          { required: true, message: '选调入仓' },
                          ({ getFieldValue }) => ({
                            validator(_, val) {
                              if (val && val === getFieldValue(['items', name, 'warehouseId'])) {
                                return Promise.reject(new Error('调入仓不能与调出仓相同'));
                              }
                              return Promise.resolve();
                            },
                          }),
                        ]}
                        style={{ width: 140, marginBottom: 0 }}
                      >
                        <Select placeholder="调入仓库" options={warehouseOpts} />
                      </Form.Item>
                    )}
                    <Form.Item
                      {...rest}
                      name={[name, 'count']}
                      rules={[
                        { required: true, message: '填数量' },
                        {
                          validator: (_, val) => {
                            if (val === 0) return Promise.reject(new Error('不能为 0'));
                            if (!isCheck && val < 1) return Promise.reject(new Error('须大于 0'));
                            return Promise.resolve();
                          },
                        },
                      ]}
                      style={{ width: 100, marginBottom: 0 }}
                    >
                      <InputNumber precision={0} min={isCheck ? undefined : 1} placeholder={isCheck ? '盈+/亏-' : '数量'} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item {...rest} name={[name, 'productPrice']} style={{ width: 110, marginBottom: 0 }}>
                      <InputNumber min={0} precision={2} placeholder="单价(元)" style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item {...rest} name={[name, 'remark']} style={{ width: 120, marginBottom: 0 }}>
                      <Input placeholder="行备注" maxLength={255} />
                    </Form.Item>
                    {fields.length > 1 && <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />}
                  </Space>
                ))}
                <Button
                  type="dashed"
                  block
                  icon={<PlusOutlined />}
                  onClick={() => add({ warehouseId: defaultWhId, count: 1, productPrice: 0 })}
                >
                  添加明细行
                </Button>
                <Form.ErrorList errors={errors} />
              </>
            )}
          </Form.List>
        </Form.Item>

        <Form.Item name="remark" label="单据备注">
          <Input.TextArea rows={2} maxLength={500} placeholder="选填备注" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
