'use client';

import React, { useEffect, useState } from 'react';
import { Alert, App, Form, Input, InputNumber, Modal, Space, Tag } from 'antd';
import { axiosInstance } from '@/lib/axios';
import {
  HrmPerformanceAssessment,
  PERF_GRADE_COLORS,
  calcGradeByScore,
} from './types';

interface Props {
  open: boolean;
  record: HrmPerformanceAssessment | null;
  employeeLabel?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const PerformanceEvalModal: React.FC<Props> = ({
  open,
  record,
  employeeLabel,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const currentScore = Form.useWatch('score', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      score: record?.score ?? 85,
      comment: record?.comment || '',
    });
  }, [open, record, form]);

  const handleOk = async () => {
    if (!record) return;
    try {
      const v = await form.validateFields();
      const payload: Record<string, any> = {
        score: Number(v.score),
      };
      if (v.comment?.trim()) {
        payload.comment = v.comment.trim();
      }
      setSaving(true);
      const res = await axiosInstance.put(`/hrm/performance/${record.id}/evaluate`, payload);
      message.success(`绩效评定完成，评定等级：${res.data?.grade || calcGradeByScore(payload.score)}`);
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '提交绩效评分失败');
    } finally {
      setSaving(false);
    }
  };

  const previewGrade =
    typeof currentScore === 'number' && !Number.isNaN(currentScore)
      ? calcGradeByScore(currentScore)
      : null;

  return (
    <Modal
      forceRender
      title={record ? `绩效评分定级 - ${employeeLabel || `员工 #${record.employeeId}`} (${record.period})` : '绩效评分定级'}
      open={open}
      width={520}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="等级自动评定规则：≥95 分为 S，≥85 分为 A，≥70 分为 B，≥60 分为 C，<60 分为 D。"
      />
      <Form form={form} layout="vertical">
        <Form.Item
          name="score"
          label={
            <Space>
              <span>考核评分（0 ~ 100 分）</span>
              {previewGrade && (
                <Tag color={PERF_GRADE_COLORS[previewGrade]}>预计等级：{previewGrade}</Tag>
              )}
            </Space>
          }
          rules={[
            { required: true, message: '请输入考核评分' },
            { type: 'number', min: 0, max: 100, message: '评分须在 0~100 之间' },
          ]}
        >
          <InputNumber min={0} max={100} step={1} precision={1} style={{ width: '100%' }} addonAfter="分" />
        </Form.Item>
        <Form.Item
          name="comment"
          label="考核评语（选填）"
          rules={[{ max: 500, message: '最多 500 个字符' }]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="请填写绩效面谈反馈、亮点及改进建议" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
