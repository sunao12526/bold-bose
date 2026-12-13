'use client';

import React from 'react';
import { Button, Descriptions, Divider, Drawer, Popconfirm, Space, Tag, Typography } from 'antd';
import { CheckCircleOutlined } from '@ant-design/icons';
import {
  formatDateTime,
  getDocStatusMeta,
  getUserDisplay,
  OaOfficialDoc,
  OFFICIAL_DOC_DIRECTION_OPTIONS,
  OFFICIAL_DOC_URGENCY_OPTIONS,
  SimpleUser,
} from './types';

interface Props {
  record: OaOfficialDoc | null;
  userMap: Record<number, SimpleUser>;
  onClose: () => void;
  onHandleDoc: (doc: OaOfficialDoc) => Promise<void>;
}

export const OfficialDocDetailDrawer: React.FC<Props> = ({
  record,
  userMap,
  onClose,
  onHandleDoc,
}) => {
  const dirMeta = record
    ? OFFICIAL_DOC_DIRECTION_OPTIONS.find((o) => o.value === record.direction)
    : null;
  const urgMeta = record
    ? OFFICIAL_DOC_URGENCY_OPTIONS.find((o) => o.value === record.urgency)
    : null;
  const statusMeta = record ? getDocStatusMeta(record.direction, record.status) : null;
  const actionLabel = record?.direction === 1 ? '签发公文' : '签收公文';

  return (
    <Drawer
      title="公文正文详情"
      open={Boolean(record)}
      width={660}
      onClose={onClose}
      extra={
        record && record.status === 0 ? (
          <Popconfirm title={`确认${actionLabel}？`} onConfirm={() => onHandleDoc(record)}>
            <Button type="primary" size="small" icon={<CheckCircleOutlined />}>
              {actionLabel}
            </Button>
          </Popconfirm>
        ) : null
      }
    >
      {record && (
        <div>
          <Typography.Title level={4} style={{ marginTop: 0 }}>
            <Space wrap>
              {dirMeta && <Tag color={dirMeta.color}>{dirMeta.label}</Tag>}
              {urgMeta && <Tag color={urgMeta.color}>{urgMeta.label}</Tag>}
              <span>{record.title}</span>
            </Space>
          </Typography.Title>
          <Descriptions column={2} size="small" bordered>
            <Descriptions.Item label="公文字号">{record.docNo}</Descriptions.Item>
            <Descriptions.Item label="流转状态">
              {statusMeta && <Tag color={statusMeta.color}>{statusMeta.label}</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="拟稿人">
              {getUserDisplay(record.creatorId, userMap)}
            </Descriptions.Item>
            <Descriptions.Item label="拟稿时间">
              {formatDateTime(record.createdAt)}
            </Descriptions.Item>
            <Descriptions.Item label={record.direction === 1 ? '签发时间' : '签收时间'} span={2}>
              {formatDateTime(record.handleAt)}
            </Descriptions.Item>
          </Descriptions>
          <Divider orientation="left">公文正文</Divider>
          <Typography.Paragraph
            style={{
              whiteSpace: 'pre-wrap',
              lineHeight: 1.9,
              background: '#fafafa',
              padding: 16,
              borderRadius: 6,
            }}
          >
            {record.content}
          </Typography.Paragraph>
        </div>
      )}
    </Drawer>
  );
};
