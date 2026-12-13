'use client';

import React, { useMemo } from 'react';
import { Button, Form, Input, InputNumber, Select, Space, Typography } from 'antd';
import type { FormInstance } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { SimpleItem, WmsOrderType } from './types';

interface Props {
  form: FormInstance;
  orderType: WmsOrderType;
  items: SimpleItem[];
}

export const OrderDetailFields: React.FC<Props> = ({ form, orderType, items }) => {
  const isCheck = orderType === 'CHECK';
  const detailsWatch = Form.useWatch('details', form) as Array<Record<string, any>> | undefined;

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const itemOpts = useMemo(
    () => items.map((i) => ({ label: `${i.itemName}（${i.itemCode}）`, value: i.id })),
    [items],
  );

  const summary = useMemo(() => {
    const rows = Array.isArray(detailsWatch) ? detailsWatch : [];
    const totalQty = rows.reduce((acc, row) => {
      const q = isCheck ? Number(row?.targetQuantity ?? 0) : Number(row?.quantity ?? 0);
      return acc + (Number.isFinite(q) ? q : 0);
    }, 0);
    const totalYuan = rows.reduce((acc, row) => {
      const amt = Number(row?.amountYuan ?? 0);
      return acc + (Number.isFinite(amt) ? amt : 0);
    }, 0);
    return { totalQty, totalYuan };
  }, [detailsWatch, isCheck]);

  const handleItemChange = (rowIdx: number, itemId: number) => {
    const found = itemMap.get(itemId);
    if (found?.skuCode) {
      form.setFieldValue(['details', rowIdx, 'skuCode'], found.skuCode);
    }
  };

  return (
    <Form.Item
      label={
        isCheck
          ? '盘点明细（填写盘点后的实际数量，执行过账时系统自动与现存数量比对并调平库存）'
          : '货品明细'
      }
      required
    >
      <Form.List
        name="details"
        rules={[
          {
            validator: async (_, v) => {
              if (!Array.isArray(v) || v.length < 1) {
                return Promise.reject(new Error('请至少添加一条货品明细'));
              }
            },
          },
        ]}
      >
        {(fields, { add, remove }, { errors }) => (
          <>
            {fields.map(({ key, name, ...rest }) => (
              <Space key={key} wrap align="baseline" style={{ display: 'flex', marginBottom: 8 }}>
                <Form.Item
                  {...rest}
                  name={[name, 'itemId']}
                  rules={[{ required: true, message: '请选择货品' }]}
                  style={{ width: 230, marginBottom: 0 }}
                >
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="选择货品"
                    options={itemOpts}
                    onChange={(val) => handleItemChange(name, val)}
                  />
                </Form.Item>
                <Form.Item {...rest} name={[name, 'skuCode']} rules={[{ max: 64 }]} style={{ width: 130, marginBottom: 0 }}>
                  <Input placeholder="SKU（选填）" />
                </Form.Item>
                {isCheck ? (
                  <Form.Item
                    {...rest}
                    name={[name, 'targetQuantity']}
                    rules={[{ required: true, message: '填写盘点实数' }]}
                    style={{ width: 130, marginBottom: 0 }}
                  >
                    <InputNumber min={0} precision={0} placeholder="盘点实数" style={{ width: '100%' }} />
                  </Form.Item>
                ) : (
                  <Form.Item
                    {...rest}
                    name={[name, 'quantity']}
                    rules={[{ required: true, message: '填写数量' }]}
                    style={{ width: 110, marginBottom: 0 }}
                  >
                    <InputNumber min={1} precision={0} placeholder="数量" style={{ width: '100%' }} />
                  </Form.Item>
                )}
                <Form.Item {...rest} name={[name, 'amountYuan']} style={{ width: 120, marginBottom: 0 }}>
                  <InputNumber min={0} precision={2} placeholder="金额(元)" style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item {...rest} name={[name, 'remark']} rules={[{ max: 255 }]} style={{ width: 140, marginBottom: 0 }}>
                  <Input placeholder="行备注" maxLength={255} />
                </Form.Item>
                {fields.length > 1 && (
                  <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
                )}
              </Space>
            ))}
            <Button
              type="dashed"
              block
              icon={<PlusOutlined />}
              onClick={() =>
                add(isCheck ? { skuCode: '', targetQuantity: 0, amountYuan: 0 } : { skuCode: '', quantity: 1, amountYuan: 0 })
              }
            >
              添加明细行
            </Button>
            <div style={{ marginTop: 8, textAlign: 'right' }}>
              <Typography.Text type="secondary">
                合计数量：<strong>{summary.totalQty}</strong>　|　合计金额：<strong>¥{summary.totalYuan.toFixed(2)}</strong>
              </Typography.Text>
            </div>
            <Form.ErrorList errors={errors} />
          </>
        )}
      </Form.List>
    </Form.Item>
  );
};
