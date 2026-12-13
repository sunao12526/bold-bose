'use client';

import React, { useEffect, useState } from 'react';
import { Button, DatePicker, Form, Input, InputNumber, Modal, Select, Space, Typography, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { centToYuan, errMsg, formatYuan, yuanToCent, type ErpTradeOrder, type SimpleOption } from './shared';

interface Props {
  open: boolean;
  /** 编辑时传入原单据，新增为 null */
  editing: ErpTradeOrder | null;
  type: string;
  typeLabel: string;
  partnerLabel: string;
  products: SimpleOption[];
  warehouses: SimpleOption[];
  partners: SimpleOption[];
  accounts: SimpleOption[];
  /** 选择产品时带出的默认单价字段 */
  priceField: 'purchasePrice' | 'salePrice';
  onClose: () => void;
  onSaved: () => void;
}

interface FormItem {
  productId?: number;
  warehouseId?: number;
  count?: number;
  price?: number; // 元
  remark?: string;
}

/** 采购/销售单据新增/编辑弹窗（含明细行 items 编辑），金额输入为元，提交时转为分 */
export default function OrderFormModal(props: Props) {
  const { open, editing, type, typeLabel, partnerLabel, products, warehouses, partners, accounts, priceField } = props;
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const items: FormItem[] = Form.useWatch('items', form) ?? [];
  const otherPrice: number = Form.useWatch('otherPrice', form) ?? 0;

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const defaultWarehouse = warehouses.find((w) => w.defaultStatus)?.id;
    if (editing) {
      form.setFieldsValue({
        no: editing.no,
        partnerId: editing.partnerId ?? undefined,
        accountId: editing.accountId ?? undefined,
        orderTime: dayjs(editing.orderTime),
        otherPrice: centToYuan(editing.otherPrice),
        remark: editing.remark ?? undefined,
        items: (editing.items ?? []).map((i) => ({
          productId: i.productId,
          warehouseId: i.warehouseId,
          count: i.count,
          price: centToYuan(i.productPrice),
          remark: i.remark,
        })),
      });
    } else {
      form.setFieldsValue({
        orderTime: dayjs(),
        otherPrice: 0,
        items: [{ warehouseId: defaultWarehouse, count: 1, price: 0 }],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  const itemsTotal = items.reduce((s, i) => s + yuanToCent(i?.price) * Math.abs(i?.count ?? 0), 0);
  const grandTotal = itemsTotal + yuanToCent(otherPrice);

  const handleProductChange = (index: number, productId: number) => {
    const product = products.find((p) => p.id === productId);
    const list = [...(form.getFieldValue('items') ?? [])];
    list[index] = { ...list[index], price: centToYuan(product?.[priceField]) };
    form.setFieldsValue({ items: list });
  };

  const handleOk = async () => {
    const v = await form.validateFields();
    const payload: Record<string, unknown> = {
      type,
      partnerId: v.partnerId ?? null,
      accountId: v.accountId ?? null,
      orderTime: (v.orderTime as dayjs.Dayjs).toISOString(),
      otherPrice: yuanToCent(v.otherPrice),
      remark: v.remark || null,
      items: (v.items as FormItem[]).map((i) => {
        const productPrice = yuanToCent(i.price);
        return {
          productId: i.productId,
          warehouseId: i.warehouseId,
          count: i.count,
          productPrice,
          totalPrice: productPrice * Math.abs(i.count ?? 0),
          ...(i.remark ? { remark: i.remark } : {}),
        };
      }),
    };
    if (v.no?.trim()) payload.no = v.no.trim();
    setSaving(true);
    try {
      if (editing) await axiosInstance.put(`/erp/trade-order/${editing.id}`, payload);
      else await axiosInstance.post('/erp/trade-order', payload);
      message.success('保存成功');
      props.onSaved();
    } catch (e) {
      message.error(errMsg(e, '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? `编辑${typeLabel}` : `新增${typeLabel}`} open={open} forceRender width={960}
      confirmLoading={saving} onOk={handleOk} onCancel={props.onClose}
    >
      <Form form={form} layout="vertical">
        <Space align="start" wrap size={16}>
          <Form.Item name="no" label="单据编号" style={{ width: 220 }}>
            <Input placeholder="留空自动生成" maxLength={64} />
          </Form.Item>
          <Form.Item name="partnerId" label={partnerLabel} style={{ width: 220 }} rules={[{ required: true, message: `请选择${partnerLabel}` }]}>
            <Select showSearch optionFilterProp="label" placeholder={`请选择${partnerLabel}`} options={partners.map((p) => ({ value: p.id, label: p.name }))} />
          </Form.Item>
          <Form.Item name="accountId" label="结算账户" style={{ width: 200 }}>
            <Select allowClear placeholder="可选" options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
          </Form.Item>
          <Form.Item name="orderTime" label="单据日期" style={{ width: 220 }} rules={[{ required: true, message: '请选择单据日期' }]}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
        </Space>
        <Typography.Text strong>产品明细</Typography.Text>
        <Form.List name="items" rules={[{ validator: async (_, v) => { if (!v || v.length < 1) throw new Error('至少添加一条明细'); } }]}>
          {(fields, { add, remove }, { errors }) => (
            <div style={{ marginTop: 8 }}>
              {fields.map(({ key, name }) => (
                <Space key={key} align="baseline" wrap style={{ display: 'flex' }}>
                  <Form.Item name={[name, 'productId']} rules={[{ required: true, message: '选择产品' }]}>
                    <Select
                      showSearch optionFilterProp="label" placeholder="产品" style={{ width: 200 }}
                      options={products.map((p) => ({ value: p.id, label: `${p.name}（${p.barCode}）` }))}
                      onChange={(val) => handleProductChange(name, val)}
                    />
                  </Form.Item>
                  <Form.Item name={[name, 'warehouseId']} rules={[{ required: true, message: '选择仓库' }]}>
                    <Select placeholder="仓库" style={{ width: 140 }} options={warehouses.map((w) => ({ value: w.id, label: w.name }))} />
                  </Form.Item>
                  <Form.Item name={[name, 'count']} rules={[{ required: true, message: '数量' }]}>
                    <InputNumber min={1} precision={0} placeholder="数量" style={{ width: 100 }} />
                  </Form.Item>
                  <Form.Item name={[name, 'price']} rules={[{ required: true, message: '单价' }]}>
                    <InputNumber min={0} precision={2} prefix="¥" placeholder="单价(元)" style={{ width: 130 }} />
                  </Form.Item>
                  <span style={{ display: 'inline-block', width: 100 }}>
                    {formatYuan(yuanToCent(items[name]?.price) * Math.abs(items[name]?.count ?? 0))}
                  </span>
                  <Form.Item name={[name, 'remark']}>
                    <Input placeholder="备注" maxLength={255} style={{ width: 130 }} />
                  </Form.Item>
                  <Button type="text" danger icon={<DeleteOutlined />} disabled={fields.length <= 1} onClick={() => remove(name)} />
                </Space>
              ))}
              <Form.ErrorList errors={errors} />
              <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ count: 1, price: 0, warehouseId: warehouses.find((w) => w.defaultStatus)?.id })}>
                添加明细
              </Button>
            </div>
          )}
        </Form.List>
        <Space align="start" wrap size={16} style={{ marginTop: 16 }}>
          <Form.Item name="otherPrice" label="其它费用(元)" style={{ width: 160 }}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="remark" label="备注" style={{ width: 380 }}>
            <Input maxLength={500} />
          </Form.Item>
          <div style={{ paddingTop: 30 }}>
            <Typography.Text type="secondary">明细合计 {formatYuan(itemsTotal)}，</Typography.Text>
            <Typography.Text strong> 单据总额 {formatYuan(grandTotal)}</Typography.Text>
          </div>
        </Space>
      </Form>
    </Modal>
  );
}
