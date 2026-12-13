'use client';

import React from 'react';
import { Descriptions, Divider, Drawer, Space, Tag, Typography } from 'antd';
import { PushpinOutlined } from '@ant-design/icons';
import {
  formatDateTime,
  getAnnouncementStatusMeta,
  getAnnouncementTypeMeta,
  getUserDisplay,
  OaAnnouncement,
  SimpleUser,
} from './types';

interface Props {
  record: OaAnnouncement | null;
  userMap: Record<number, SimpleUser>;
  onClose: () => void;
}

export const AnnouncementDetailDrawer: React.FC<Props> = ({
  record,
  userMap,
  onClose,
}) => {
  const typeMeta = record ? getAnnouncementTypeMeta(record.type) : null;
  const statusMeta = record ? getAnnouncementStatusMeta(record.status) : null;

  return (
    <Drawer
      title="公告详情"
      open={Boolean(record)}
      width={620}
      onClose={onClose}
    >
      {record && typeMeta && statusMeta ? (
        <div>
          <Typography.Title level={4} style={{ marginTop: 0 }}>
            <Space wrap>
              {record.top && (
                <Tag color="red" icon={<PushpinOutlined />}>
                  置顶
                </Tag>
              )}
              <span>{record.title}</span>
            </Space>
          </Typography.Title>
          <Descriptions column={2} size="small" bordered>
            <Descriptions.Item label="公告类型">
              <Tag color={typeMeta.color}>{typeMeta.label}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="发布状态">
              <Tag color={statusMeta.color}>{statusMeta.label}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="发布人">
              {getUserDisplay(record.creatorId, userMap)}
            </Descriptions.Item>
            <Descriptions.Item label="发布时间">
              {formatDateTime(record.publishAt)}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {formatDateTime(record.createdAt)}
            </Descriptions.Item>
            <Descriptions.Item label="更新时间">
              {formatDateTime(record.updatedAt)}
            </Descriptions.Item>
          </Descriptions>
          <Divider orientation="left">正文内容</Divider>
          <Typography.Paragraph
            style={{
              whiteSpace: 'pre-wrap',
              lineHeight: 1.8,
              background: '#fafafa',
              padding: 16,
              borderRadius: 6,
            }}
          >
            {record.content}
          </Typography.Paragraph>
        </div>
      ) : null}
    </Drawer>
  );
};
