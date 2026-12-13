'use client';

import React from 'react';
import { Descriptions, Divider, Drawer, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  formatCents,
  formatDateTime,
  getUserDisplay,
  OaReimbursement,
  OaReimbursementDetail,
  REIMBURSEMENT_STATUS_MAP,
  REIMBURSEMENT_TYPE_OPTIONS,
  SimpleUser,
} from './types';

interface Props {
  record: OaReimbursement | null;
  userMap: Record<number, SimpleUser>;
  onClose: () => void;
}

export const ReimbursementDetailDrawer: React.FC<Props> = ({
  record,
  userMap,
  onClose,
}) => {
  const typeMeta = record
    ? REIMBURSEMENT_TYPE_OPTIONS.find((t) => t.value === record.type)
    : null;
  const statusMeta = record ? REIMBURSEMENT_STATUS_MAP[record.status] : null;

  const detailCols: ColumnsType<OaReimbursementDetail> = [
    { title: '序号', key: 'idx', width: 64, render: (_, __, i) => i + 1 },
    { title: '费用科目', dataIndex: 'category', width: 140 },
    {
      title: '报销金额',
      dataIndex: 'amount',
      width: 130,
      align: 'right',
      render: (val: number) => (
        <Typography.Text strong>{formatCents(val)}</Typography.Text>
      ),
    },
    { title: '备注说明', dataIndex: 'remark', render: (v) => v || '-' },
  ];

  return (
    <Drawer
      title="报销单明细详情"
      open={Boolean(record)}
      width={660}
      onClose={onClose}
    >
      {record && (
        <div>
          <Descriptions column={2} size="small" bordered>
            <Descriptions.Item label="报销单号">{record.no}</Descriptions.Item>
            <Descriptions.Item label="当前状态">
              <Tag color={statusMeta?.color || 'default'}>
                {statusMeta?.label || `状态 ${record.status}`}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="报销标题" span={2}>
              {record.title}
            </Descriptions.Item>
            <Descriptions.Item label="报销类型">
              <Tag color={typeMeta?.color || 'default'}>
                {typeMeta?.label || `类型 ${record.type}`}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="报销总额">
              <Typography.Text strong style={{ color: '#cf1322' }}>
                {formatCents(record.totalAmount)}
              </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="申请人">
              {getUserDisplay(record.userId, userMap)}
            </Descriptions.Item>
            <Descriptions.Item label="提交时间">
              {formatDateTime(record.createdAt)}
            </Descriptions.Item>
            <Descriptions.Item label="审批时间">
              {formatDateTime(record.auditTime)}
            </Descriptions.Item>
            <Descriptions.Item label="打款时间">
              {formatDateTime(record.payTime)}
            </Descriptions.Item>
          </Descriptions>

          <Divider orientation="left">费用明细清单</Divider>
          <Table
            rowKey={(_, i) => String(i)}
            size="small"
            pagination={false}
            columns={detailCols}
            dataSource={Array.isArray(record.details) ? record.details : []}
          />
        </div>
      )}
    </Drawer>
  );
};
