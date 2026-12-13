'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { App, Button, Descriptions, Drawer, Popconfirm, Space, Spin, Tag, Typography } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  LikeOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  PmsKnowledgeDoc,
  PmsKnowledgeLibrary,
  SimpleUser,
  formatDateTimeStr,
  formatUserLabel,
} from './types';

interface Props {
  open: boolean;
  docId: number | null;
  libraries: PmsKnowledgeLibrary[];
  users: SimpleUser[];
  onClose: () => void;
  onEdit: (doc: PmsKnowledgeDoc) => void;
  onCreateChild: (doc: PmsKnowledgeDoc) => void;
  onChanged: () => void;
}

export const DocReaderDrawer: React.FC<Props> = ({
  open,
  docId,
  libraries,
  users,
  onClose,
  onEdit,
  onCreateChild,
  onChanged,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [liking, setLiking] = useState(false);
  const [doc, setDoc] = useState<PmsKnowledgeDoc | null>(null);
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  const fetchDoc = useCallback(async () => {
    if (!docId) return;
    setLoading(true);
    try {
      const res = await axiosInstance.get(`/pms/knowledge/doc/${docId}`);
      setDoc(res.data || null);
      onChangedRef.current();
    } catch (err: any) {
      message.error(err?.message || '读取文档详情失败');
    } finally {
      setLoading(false);
    }
  }, [docId, message]);

  useEffect(() => {
    if (open && docId) {
      fetchDoc();
    } else if (!open) {
      setDoc(null);
    }
  }, [open, docId, fetchDoc]);

  const handleLike = async () => {
    if (!doc) return;
    setLiking(true);
    try {
      const res = await axiosInstance.put(`/pms/knowledge/doc/${doc.id}/like`);
      setDoc(res.data || { ...doc, likeCount: doc.likeCount + 1 });
      message.success('点赞成功');
      onChanged();
    } catch (err: any) {
      message.error(err?.message || '点赞失败');
    } finally {
      setLiking(false);
    }
  };

  const handleSoftDelete = async () => {
    if (!doc) return;
    try {
      await axiosInstance.delete(`/pms/knowledge/doc/${doc.id}`);
      message.success('文档已移入回收站');
      onChanged();
      onClose();
    } catch (err: any) {
      message.error(err?.message || '移入回收站失败');
    }
  };

  const libName = doc
    ? libraries.find((l) => l.id === doc.libraryId)?.name || `空间 #${doc.libraryId}`
    : '-';

  return (
    <Drawer
      title={doc ? doc.title : '阅读知识文档'}
      open={open}
      onClose={onClose}
      width={680}
      extra={
        doc && (
          <Space>
            <Button size="small" icon={<LikeOutlined />} loading={liking} onClick={handleLike}>
              点赞 ({doc.likeCount})
            </Button>
            <Button size="small" icon={<PlusOutlined />} onClick={() => onCreateChild(doc)}>
              子文档
            </Button>
            <Button type="primary" size="small" icon={<EditOutlined />} onClick={() => onEdit(doc)}>
              编辑
            </Button>
            <Popconfirm title="确认将该文档移入回收站？" onConfirm={handleSoftDelete}>
              <Button danger size="small" icon={<DeleteOutlined />}>
                回收站
              </Button>
            </Popconfirm>
          </Space>
        )
      }
    >
      <Spin spinning={loading}>
        {doc && (
          <>
            <Descriptions size="small" column={2} bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="所属空间">{libName}</Descriptions.Item>
              <Descriptions.Item label="创建人">
                {formatUserLabel(doc.creatorId, users)}
              </Descriptions.Item>
              <Descriptions.Item label="浏览 / 点赞">
                <Space>
                  <Tag icon={<EyeOutlined />} color="blue">
                    {doc.viewCount} 次阅读
                  </Tag>
                  <Tag icon={<LikeOutlined />} color="magenta">
                    {doc.likeCount} 次点赞
                  </Tag>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="最近更新">
                {formatDateTimeStr(doc.updatedAt)}
              </Descriptions.Item>
            </Descriptions>
            <Typography.Paragraph
              style={{
                whiteSpace: 'pre-wrap',
                background: '#fafafa',
                padding: 16,
                borderRadius: 8,
                lineHeight: 1.75,
                minHeight: 240,
              }}
            >
              {doc.content}
            </Typography.Paragraph>
          </>
        )}
      </Spin>
    </Drawer>
  );
};
