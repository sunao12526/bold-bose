'use client';

import React, { useEffect, useState } from 'react';
import { Button, DatePicker, Form, Input, InputNumber, Modal, Select, Space, Typography, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  errMsg,
  formatYuan,
  yuanToCent,
  type ErpTradeOrder,
  type PageResult,
  type SimpleOption,
} from '../../purchase/components/shared';

interface Props {
  open: boolean;
  type: 'RECEIPT' | 'PAYMENT';
  typeLabel: string;
  partnerLabel: string;
  partners: SimpleOption[];
  accounts: SimpleOption[];
  onClose: () => void;
  onSaved: () => void;
}

interface FinanceFormItem {
  bizId?: number;
  bizNo?: string;
  price?: number; // 元
  remark?: string;
}

/** 新增财务收款/付款单弹窗（金额输入为元，提交时转为分，单行金额 >= 0.01 元） */
export default function FinanceOrderModal(props: Props) {
  const { open, type, typeLabel, partnerLabel, partners, accounts } = props;
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [bizOrders, setBizOrders] = useState<ErpTradeOrder[]>([]);
  const items: FinanceFormItem[] = Form.useWatch('items', form) ?? [];
  const selectedPartnerId: number | undefined = Form.useWatch('partnerId', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const defaultAccount = accounts.find((a) => a.defaultStatus)?.id;
    form.setFieldsValue({
      accountId: defaultAccount,
      financeTime: dayjs(),
      items: [{ price: undefined }],
    });
    // 拉取对应出入库单据供明细行可选关联
    const bizType = type === 'RECEIPT' ? 'SALE_OUT' : 'PURCHASE_IN';
    axiosInstance
      .get<PageResult<ErpTradeOrder>>('/erp/trade-order/page', {
        params: { page: 1, pageSize: 100, type: bizType },
      })
      .then((res) => setBizOrders(res.data?.items ?? []))
      .catch(() => setBizOrders([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type]);

  const filteredBizOrders = selectedPartnerId
    ? bizOrders.filter((o) => o.partnerId === selectedPartnerId)
    : bizOrders;

  const totalCent = items.reduce((sum, i) => sum + yuanToCent(i?.price), 0);

  const handleSelectBiz = (index: number, bizId?: number) => {
    const list = [...(form.getFieldValue('items') ?? [])];
    const order = bizOrders.find((o) => o.id === bizId);
    list[index] = {
      ...list[index],
      bizId: order?.id,
      bizNo: order?.no,
      price: order && !list[index]?.price ? order.totalPrice / 100 : list[index]?.price,
    };
    form.setFieldsValue({ items: list });
  };

  const handleOk = async () => {
    const v = await form.validateFields();
    const payload: Record<string, unknown> = {
      type,
      partnerId: v.partnerId,
      accountId: v.accountId,
      financeTime: (v.financeTime as dayjs.Dayjs).toISOString(),
      remark: v.remark || null,
      items: (v.items as FinanceFormItem[]).map((i) => ({
        ...(i.bizId ? { bizId: i.bizId } : {}),
        ...(i.bizNo ? { bizNo: i.bizNo } : {}),
        price: yuanToCent(i.price),
        ...(i.remark ? { remark: i.remark } : {}),
      })),
    };
    if (v.no?.trim()) payload.no = v.no.trim();

    setSaving(true);
    try {
      await axiosInstance.post('/erp/finance-order', payload);
      message.success('创建成功');
      props.onSaved();
    } catch (e) {
      message.error(errMsg(e, '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`新增${typeLabel}`}
      open={open}
      forceRender
      width={880}
      confirmLoading={saving}
      onOk={handleOk}
      onCancel={props.onClose}
    >
      <Form form={form} layout="vertical">
        <Space align="start" wrap size={16}>
          <Form.Item name="no" label="单据编号" style={{ width: 200 }}>
            <Input placeholder="留空自动生成" maxLength={64} />
          </Form.Item>
          <Form.Item
            name="partnerId"
            label={partnerLabel}
            style={{ width: 210 }}
            rules={[{ required: true, message: `请选择${partnerLabel}` }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder={`请选择${partnerLabel}`}
              options={partners.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Form.Item>
          <Form.Item
            name="accountId"
            label="结算账户"
            style={{ width: 190 }}
            rules={[{ required: true, message: '请选择结算账户' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="请选择结算账户"
              options={accounts.map((a) => ({ value: a.id, label: a.name }))}
            />
          </Form.Item>
          <Form.Item
            name="financeTime"
            label="单据日期"
            style={{ width: 200 }}
            rules={[{ required: true, message: '请选择单据日期' }]}
          >
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
        </Space>

        <Typography.Text strong>收付款明细</Typography.Text>
        <Form.List
          name="items"
          rules={[
            {
              validator: async (_, val) => {
                if (!val || val.length < 1) throw new Error('至少添加一条明细');
              },
            },
          ]}
        >
          {(fields, { add, remove }, { errors }) => (
            <div style={{ marginTop: 8 }}>
              {fields.map(({ key, name }) => (
                <Space key={key} align="baseline" wrap style={{ display: 'flex' }}>
                  <Form.Item name={[name, 'bizId']}>
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      placeholder={type === 'RECEIPT' ? '关联销售出库单(可选)' : '关联采购入库单(可选)'}
                      style={{ width: 240 }}
                      options={filteredBizOrders.map((o) => ({
                        value: o.id,
                        label: `${o.no} (${formatYuan(o.totalPrice)})`,
                      }))}
                      onChange={(val) => handleSelectBiz(name, val)}
                    />
                  </Form.Item>
                  <Form.Item name={[name, 'bizNo']}>
                    <Input placeholder="关联单号(可选)" maxLength={64} style={{ width: 170 }} />
                  </Form.Item>
                  <Form.Item
                    name={[name, 'price']}
                    rules={[
                      { required: true, message: '请输入金额' },
                      {
                        validator: async (_, val) => {
                          if (val !== undefined && val !== null && yuanToCent(val) < 1) {
                            throw new Error('金额须 ≥ 0.01 元');
                          }
                        },
                      },
                    ]}
                  >
                    <InputNumber
                      min={0.01}
                      precision={2}
                      prefix="¥"
                      placeholder="金额(元)"
                      style={{ width: 150 }}
                    />
                  </Form.Item>
                  <Form.Item name={[name, 'remark']}>
                    <Input placeholder="备注" maxLength={255} style={{ width: 180 }} />
                  </Form.Item>
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    disabled={fields.length <= 1}
                    onClick={() => remove(name)}
                  />
                </Space>
              ))}
              <Form.ErrorList errors={errors} />
              <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ price: undefined })}>
                添加明细
              </Button>
            </div>
          )}
        </Form.List>

        <Space align="start" wrap size={16} style={{ marginTop: 16 }}>
          <Form.Item name="remark" label="备注" style={{ width: 480 }}>
            <Input maxLength={500} placeholder="请输入备注" />
          </Form.Item>
          <div style={{ paddingTop: 30 }}>
            <Typography.Text strong>合计金额：{formatYuan(totalCent)}</Typography.Text>
          </div>
        </Space>
      </Form>
    </Modal>
  );
}
