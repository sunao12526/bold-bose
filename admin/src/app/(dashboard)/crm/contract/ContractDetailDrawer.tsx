'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, DatePicker, Descriptions, Divider, Drawer, Empty, Form, Input, Select, Spin, Tag, Timeline } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { AUDIT_META, ContractRecord, formatMoney } from './types';

interface FollowUpRecord {
  id: number;
  type: number;
  content: string;
  nextTime: string | null;
  creatorUserId: number;
  createdAt: string;
}

const FOLLOW_TYPES = [
  { value: 1, label: '电话沟通' },
  { value: 2, label: '微信联系' },
  { value: 3, label: '上门拜访' },
];

const fmtDate = (v?: string | null) => (v ? dayjs(v).format('YYYY-MM-DD') : '-');
const fmtDateTime = (v?: string | null) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-');

interface Props {
  contractId: number | null;
  customerMap: Record<number, string>;
  businessMap: Record<number, string>;
  onClose: () => void;
}

export const ContractDetailDrawer: React.FC<Props> = ({ contractId, customerMap, businessMap, onClose }) => {
  const { message } = App.useApp();
  const [detail, setDetail] = useState<ContractRecord | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const loadData = useCallback(async () => {
    if (!contractId) return;
    setLoading(true);
    try {
      const [detailRes, fuRes] = await Promise.all([
        axiosInstance.get<ContractRecord>(`/crm/contract/${contractId}`),
        axiosInstance.get<{ items: FollowUpRecord[] }>('/crm/follow-up-record/page', {
          params: { bizType: 5, bizId: contractId, page: 1, pageSize: 50 },
        }),
      ]);
      setDetail(detailRes.data ?? null);
      setFollowUps(Array.isArray(fuRes.data?.items) ? fuRes.data.items : []);
    } catch (err: any) {
      message.error(err?.message || '加载合同详情失败');
    } finally {
      setLoading(false);
    }
  }, [contractId, message]);

  useEffect(() => {
    if (contractId) {
      form.resetFields();
      form.setFieldsValue({ type: 1 });
      loadData();
    } else {
      setDetail(null);
      setFollowUps([]);
    }
  }, [contractId, form, loadData]);

  const handleAddFollowUp = async () => {
    if (!contractId) return;
    let v: any;
    try {
      v = await form.validateFields();
    } catch {
      return;
    }
    setSubmitting(true);
    try {
      await axiosInstance.post('/crm/follow-up-record', {
        bizType: 5,
        bizId: contractId,
        type: v.type ?? 1,
        content: v.content.trim(),
        nextTime: v.nextTime ? (v.nextTime as dayjs.Dayjs).toISOString() : null,
      });
      message.success('跟进记录已添加');
      form.resetFields();
      form.setFieldsValue({ type: 1 });
      loadData();
    } catch (err: any) {
      message.error(err?.message || '添加跟进记录失败');
    } finally {
      setSubmitting(false);
    }
  };

  const auditMeta = detail ? (AUDIT_META[detail.auditStatus] ?? { text: String(detail.auditStatus), color: 'default' }) : null;

  return (
    <Drawer title="合同详情与跟进" open={!!contractId} forceRender width={640} onClose={onClose}>
      <Spin spinning={loading}>
        {detail && (
          <Descriptions bordered size="small" column={2}>
            <Descriptions.Item label="合同编号">{detail.no}</Descriptions.Item>
            <Descriptions.Item label="审批状态">
              {auditMeta && <Tag color={auditMeta.color}>{auditMeta.text}</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="合同名称" span={2}>{detail.name}</Descriptions.Item>
            <Descriptions.Item label="关联客户">{customerMap[detail.customerId] ?? `客户 #${detail.customerId}`}</Descriptions.Item>
            <Descriptions.Item label="关联商机">
              {detail.businessId ? (businessMap[detail.businessId] ?? `商机 #${detail.businessId}`) : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="下单日期">{fmtDate(detail.orderDate)}</Descriptions.Item>
            <Descriptions.Item label="合同期限">{`${fmtDate(detail.startTime)} ~ ${fmtDate(detail.endTime)}`}</Descriptions.Item>
            <Descriptions.Item label="产品总额">{formatMoney(detail.totalProductPrice)}</Descriptions.Item>
            <Descriptions.Item label="整单折扣">{`${detail.discountPercent}%`}</Descriptions.Item>
            <Descriptions.Item label="合同金额">
              <b style={{ color: '#cf1322' }}>{formatMoney(detail.totalPrice)}</b>
            </Descriptions.Item>
            <Descriptions.Item label="负责人">{`用户 #${detail.ownerUserId}`}</Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>{detail.remark || '-'}</Descriptions.Item>
          </Descriptions>
        )}

        <Divider orientation="left">新增跟进记录</Divider>
        <Form form={form} layout="vertical">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item name="type" label="跟进方式">
              <Select options={FOLLOW_TYPES} />
            </Form.Item>
            <Form.Item name="nextTime" label="下次联系时间">
              <DatePicker showTime style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <Form.Item name="content" label="跟进内容" rules={[{ required: true, message: '请输入跟进内容' }]}>
            <Input.TextArea rows={2} placeholder="记录合同执行、催款或沟通情况" />
          </Form.Item>
          <Button type="primary" loading={submitting} onClick={handleAddFollowUp}>
            提交跟进
          </Button>
        </Form>

        <Divider orientation="left">跟进记录（{followUps.length}）</Divider>
        {followUps.length === 0 ? (
          <Empty description="暂无跟进记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <Timeline
            items={followUps.map((f) => ({
              children: (
                <div>
                  <div style={{ marginBottom: 4 }}>
                    <Tag color="blue">{FOLLOW_TYPES.find((t) => t.value === f.type)?.label ?? `方式 ${f.type}`}</Tag>
                    <span style={{ color: '#8c8c8c', fontSize: 12 }}>{fmtDateTime(f.createdAt)}</span>
                    {f.nextTime && (
                      <span style={{ color: '#1677ff', fontSize: 12, marginLeft: 8 }}>
                        下次联系：{fmtDateTime(f.nextTime)}
                      </span>
                    )}
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{f.content}</div>
                </div>
              ),
            }))}
          />
        )}
      </Spin>
    </Drawer>
  );
};
