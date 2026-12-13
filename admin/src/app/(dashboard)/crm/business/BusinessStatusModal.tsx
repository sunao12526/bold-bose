'use client';

import React, { useEffect, useState } from 'react';
import { Alert, Form, Input, Modal, Radio, Select, Steps, message } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { BUSINESS_END_STATUS_OPTIONS, BUSINESS_STAGE_OPTIONS } from './constants';

interface Props {
  open: boolean;
  record: any | null;
  onClose: () => void;
  onSaved: () => void;
}

/** 推进商机阶段 / 标记赢单、输单、无效：PUT /crm/business/:id/status */
export const BusinessStatusModal: React.FC<Props> = ({ open, record, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const mode = Form.useWatch('mode', form) || 'stage';
  const endStatus = Form.useWatch('endStatus', form);

  useEffect(() => {
    if (!open || !record) return;
    form.resetFields();
    const isEnded = Boolean(record.endStatus);
    form.setFieldsValue({
      mode: isEnded ? 'end' : 'stage',
      statusId: record.statusId ?? 1,
      endStatus: record.endStatus ?? 1,
      endRemark: record.endRemark ?? '',
    });
  }, [open, record, form]);

  const handleSubmit = async (values: any) => {
    if (!record) return;
    const payload: Record<string, any> = {};
    if (values.mode === 'stage') {
      payload.statusId = values.statusId;
    } else {
      payload.endStatus = values.endStatus;
      if (values.endRemark?.trim()) payload.endRemark = values.endRemark.trim();
    }

    setSaving(true);
    try {
      await axiosInstance.put(`/crm/business/${record.id}/status`, payload);
      message.success(values.mode === 'stage' ? '商机阶段已推进' : '商机结单状态已更新');
      onClose();
      onSaved();
    } catch (err: any) {
      message.error(err?.message || '更新商机状态失败');
    } finally {
      setSaving(false);
    }
  };

  const currentStepIdx = Math.max(
    0,
    BUSINESS_STAGE_OPTIONS.findIndex((s) => s.value === (record?.statusId ?? 1)),
  );

  return (
    <Modal
      forceRender
      title={`推进商机阶段 - ${record?.name || ''}`}
      open={open}
      width={620}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={() => form.submit()}
    >
      <Steps
        size="small"
        current={currentStepIdx}
        style={{ marginBottom: 20 }}
        items={BUSINESS_STAGE_OPTIONS.map((s) => ({
          title: s.label,
          description: `${s.percent}%`,
        }))}
      />

      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item name="mode" label="操作方式">
          <Radio.Group
            optionType="button"
            buttonStyle="solid"
            options={[
              { value: 'stage', label: '推进商机阶段' },
              { value: 'end', label: '结束商机（赢单/输单/无效）' },
            ]}
          />
        </Form.Item>

        {mode === 'stage' ? (
          <Form.Item
            name="statusId"
            label="目标商机阶段"
            rules={[{ required: true, message: '请选择商机阶段' }]}
          >
            <Select
              options={BUSINESS_STAGE_OPTIONS.map((s) => ({
                value: s.value,
                label: `${s.label}（赢率 ${s.percent}%）`,
              }))}
            />
          </Form.Item>
        ) : (
          <>
            <Form.Item
              name="endStatus"
              label="结单结果"
              rules={[{ required: true, message: '请选择结单结果' }]}
            >
              <Radio.Group options={BUSINESS_END_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
            </Form.Item>
            {endStatus === 1 && (
              <Alert
                type="success"
                showIcon
                style={{ marginBottom: 16 }}
                message="标记为「赢单」后，系统将自动把关联客户更新为「已成交」状态。"
              />
            )}
            <Form.Item name="endRemark" label="结单备注">
              <Input.TextArea rows={3} maxLength={500} showCount placeholder="可选，说明赢单亮点或输单/无效原因" />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  );
};
