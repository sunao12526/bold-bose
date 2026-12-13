'use client';

import React, { useEffect, useState } from 'react';
import { Descriptions, Divider, Drawer, Empty, Space, Steps, Tag, Timeline, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { BPM_STATUS_MAP, BpmProcessInstanceDetail } from './types';

interface Props {
  instanceId: number | null;
  open: boolean;
  onClose: () => void;
}

export const InstanceDetailDrawer: React.FC<Props> = ({ instanceId, open, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<BpmProcessInstanceDetail | null>(null);

  useEffect(() => {
    if (!open || !instanceId) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await axiosInstance.get<BpmProcessInstanceDetail>(`/bpm/process-instance/${instanceId}`);
        if (!cancelled) setDetail(res.data);
      } catch (err: any) {
        if (!cancelled) message.error(err?.message || '获取流程实例详情失败');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [open, instanceId]);

  const statusMeta = detail ? BPM_STATUS_MAP[detail.status] || { text: `状态(${detail.status})`, color: 'default' } : null;
  const nodes = Array.isArray(detail?.model?.nodes) ? detail.model.nodes : [];

  const stepStatus = detail?.status === 3 ? 'error' : detail?.status === 2 ? 'finish' : 'process';
  const currentStep = detail?.status === 2 ? nodes.length : detail?.currentNodeIndex ?? 0;

  return (
    <Drawer title="流程实例详情与审批历史" open={open} onClose={onClose} width={680} loading={loading}>
      {detail ? (
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="实例编号">{detail.id}</Descriptions.Item>
            <Descriptions.Item label="审批状态">
              {statusMeta && <Tag color={statusMeta.color}>{statusMeta.text}</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="实例名称" span={2}>{detail.name}</Descriptions.Item>
            <Descriptions.Item label="流程标识">{detail.modelKey}</Descriptions.Item>
            <Descriptions.Item label="业务标识">{detail.businessKey || '-'}</Descriptions.Item>
            <Descriptions.Item label="发起人 ID">用户 #{detail.startUserId}</Descriptions.Item>
            <Descriptions.Item label="流程分类">{detail.categoryCode}</Descriptions.Item>
            <Descriptions.Item label="发起时间">{dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm:ss')}</Descriptions.Item>
            <Descriptions.Item label="结束时间">{detail.endTime ? dayjs(detail.endTime).format('YYYY-MM-DD HH:mm:ss') : '进行中'}</Descriptions.Item>
          </Descriptions>

          {nodes.length > 0 && (
            <div>
              <Divider orientation="left" plain style={{ margin: '8px 0 12px' }}>节点流转进度</Divider>
              <Steps
                size="small"
                current={currentStep}
                status={stepStatus}
                items={nodes.map((n) => ({
                  title: n.name,
                  description: n.type === 'CC' ? '抄送' : n.approveType === 'AND' ? '会签' : '或签',
                }))}
              />
            </div>
          )}

          <div>
            <Divider orientation="left" plain style={{ margin: '8px 0 12px' }}>表单变量（formVariables）</Divider>
            <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, maxHeight: 180, overflow: 'auto', fontSize: 12, margin: 0 }}>
              {JSON.stringify(detail.formVariables || {}, null, 2)}
            </pre>
          </div>

          <div>
            <Divider orientation="left" plain style={{ margin: '8px 0 12px' }}>审批任务记录</Divider>
            {detail.tasks?.length ? (
              <Timeline
                items={detail.tasks.map((t) => {
                  const meta = BPM_STATUS_MAP[t.status] || { text: String(t.status), color: 'default' };
                  const dotColor = t.status === 2 ? 'green' : t.status === 3 ? 'red' : t.status === 1 ? 'blue' : 'gray';
                  return {
                    color: dotColor,
                    children: (
                      <div>
                        <Space size={8} wrap>
                          <Typography.Text strong>{t.nodeName}</Typography.Text>
                          <Tag color={meta.color}>{meta.text}</Tag>
                          <Typography.Text type="secondary">办理人 #{t.assigneeUserId}</Typography.Text>
                        </Space>
                        <div style={{ fontSize: 12, color: '#595959', marginTop: 4 }}>
                          意见：{t.reason || '无'}
                        </div>
                        <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
                          创建：{dayjs(t.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                          {t.endTime ? ` ｜ 完成：${dayjs(t.endTime).format('YYYY-MM-DD HH:mm:ss')}` : ''}
                        </div>
                      </div>
                    ),
                  };
                })}
              />
            ) : (
              <Empty description="暂无审批任务记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </div>

          {detail.copies?.length > 0 && (
            <div>
              <Divider orientation="left" plain style={{ margin: '8px 0 12px' }}>抄送记录</Divider>
              <Space wrap>
                {detail.copies.map((c) => (
                  <Tag key={c.id} color={c.read ? 'default' : 'blue'}>
                    用户 #{c.userId}（{c.nodeName || c.nodeKey || '抄送'} · {c.read ? '已读' : '未读'}）
                  </Tag>
                ))}
              </Space>
            </div>
          )}
        </Space>
      ) : (
        <Empty description="未找到流程实例" />
      )}
    </Drawer>
  );
};
