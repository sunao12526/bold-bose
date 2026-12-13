'use client';

import React, { useEffect, useState } from 'react';
import { App, Button, Col, Divider, Form, Input, InputNumber, Modal, Row, Select, Typography } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { REIMBURSEMENT_TYPE_OPTIONS, yuanToCents } from './types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReimbursementModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const detailsWatch = Form.useWatch('details', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      no: '',
      type: 1,
      title: '',
      details: [{ category: '差旅交通', amountYuan: undefined, remark: '' }],
    });
  }, [open, form]);

  const totalYuan = Array.isArray(detailsWatch)
    ? detailsWatch.reduce((sum: number, item: any) => sum + Number(item?.amountYuan || 0), 0)
    : 0;

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const rawDetails = Array.isArray(values.details) ? values.details : [];
      if (rawDetails.length === 0) {
        message.error('请至少填写一条费用明细');
        return;
      }
      const details = rawDetails.map((item: any) => {
        const cents = yuanToCents(item.amountYuan);
        const row: { category: string; amount: number; remark?: string } = {
          category: String(item.category || '').trim(),
          amount: cents,
        };
        if (item.remark && String(item.remark).trim()) {
          row.remark = String(item.remark).trim();
        }
        return row;
      });
      if (details.some((d: any) => d.amount < 1)) {
        message.error('每条费用明细金额必须大于等于 0.01 元');
        return;
      }

      const payload: Record<string, any> = {
        type: Number(values.type ?? 1),
        title: values.title.trim(),
        details,
      };
      if (values.no && values.no.trim()) {
        payload.no = values.no.trim();
      }
      setSaving(true);
      await axiosInstance.post('/oa/reimbursement', payload);
      message.success('报销单提交成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交报销单失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="提交费用/差旅报销单"
      open={open}
      width={720}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={10}>
            <Form.Item name="type" label="报销类型" rules={[{ required: true, message: '请选择类型' }]}>
              <Select options={REIMBURSEMENT_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))} />
            </Form.Item>
          </Col>
          <Col span={14}>
            <Form.Item name="no" label="报销单号（选填，留空自动生成）" rules={[{ max: 64 }]}>
              <Input placeholder="留空将自动生成 BX 开头单号" maxLength={64} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="title" label="报销事由/标题" rules={[{ required: true, message: '请输入报销标题' }, { max: 200 }]}>
          <Input placeholder="例如：12月华东客户出差费用报销" maxLength={200} />
        </Form.Item>

        <Divider orientation="left" style={{ margin: '12px 0' }}>
          费用明细（金额按元填写，自动换算为分提交）
        </Divider>

        <Form.List name="details">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <Row gutter={8} key={key} align="top">
                  <Col span={7}>
                    <Form.Item
                      {...restField}
                      name={[name, 'category']}
                      rules={[{ required: true, message: '请填写费用科目' }, { max: 64 }]}
                    >
                      <Input placeholder="科目（如交通/住宿/餐饮）" maxLength={64} />
                    </Form.Item>
                  </Col>
                  <Col span={6}>
                    <Form.Item
                      {...restField}
                      name={[name, 'amountYuan']}
                      rules={[{ required: true, message: '请填写金额' }]}
                    >
                      <InputNumber min={0.01} precision={2} step={1} style={{ width: '100%' }} prefix="¥" placeholder="金额(元)" />
                    </Form.Item>
                  </Col>
                  <Col span={9}>
                    <Form.Item {...restField} name={[name, 'remark']} rules={[{ max: 255 }]}>
                      <Input placeholder="说明备注（选填）" maxLength={255} />
                    </Form.Item>
                  </Col>
                  <Col span={2} style={{ textAlign: 'center', paddingTop: 4 }}>
                    {fields.length > 1 && (
                      <Button type="text" danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} />
                    )}
                  </Col>
                </Row>
              ))}
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ category: '', amountYuan: undefined, remark: '' })}>
                添加费用明细项
              </Button>
            </>
          )}
        </Form.List>

        <div style={{ textAlign: 'right', marginTop: 12 }}>
          <Typography.Text type="secondary">报销合计金额：</Typography.Text>
          <Typography.Text strong style={{ fontSize: 18, color: '#cf1322' }}>
            ¥{totalYuan.toFixed(2)}
          </Typography.Text>
        </div>
      </Form>
    </Modal>
  );
};
