'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Col, Empty, Popconfirm, Row, Space, Spin, Tag, Tooltip } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  PushpinFilled,
  PushpinOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  AiChatConversationRecord,
  AiChatRoleRecord,
  SimpleAiKnowledge,
  SimpleAiModel,
} from './types';
import { ConversationModal } from './ConversationModal';
import { ChatMessagePane } from './ChatMessagePane';

interface Props {
  active: boolean;
  models: SimpleAiModel[];
  knowledges: SimpleAiKnowledge[];
  externalConvId?: number | null;
}

export const ChatTab: React.FC<Props> = ({ active, models, knowledges, externalConvId }) => {
  const { message } = App.useApp();
  const [conversations, setConversations] = useState<AiChatConversationRecord[]>([]);
  const [myRoles, setMyRoles] = useState<AiChatRoleRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeConv, setActiveConv] = useState<AiChatConversationRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingConv, setEditingConv] = useState<AiChatConversationRecord | null>(null);

  const loadMyRoles = useCallback(async () => {
    try {
      const res = await axiosInstance.get<{ items: AiChatRoleRecord[] }>('/ai/chat/role/my-page', {
        params: { page: 1, pageSize: 100 },
      });
      setMyRoles(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch {
      // 忽略角色拉取异常
    }
  }, []);

  const loadConversations = useCallback(async (preferredId?: number | null) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<AiChatConversationRecord[]>('/ai/chat/conversation/my-list');
      const list = Array.isArray(res.data) ? res.data : [];
      setConversations(list);
      setActiveConv((prev) => {
        const targetId = preferredId ?? prev?.id;
        if (targetId) {
          const found = list.find((c) => c.id === targetId);
          if (found) return found;
        }
        return list[0] ?? null;
      });
    } catch (err: any) {
      message.error(err?.message || '加载对话列表失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (active) {
      loadMyRoles();
      loadConversations(externalConvId);
    }
  }, [active, externalConvId, loadMyRoles, loadConversations]);

  const handleSelectConv = async (conv: AiChatConversationRecord) => {
    try {
      const res = await axiosInstance.get<AiChatConversationRecord>(`/ai/chat/conversation/${conv.id}`);
      setActiveConv(res.data || conv);
    } catch {
      setActiveConv(conv);
    }
  };

  const handleTogglePin = async (conv: AiChatConversationRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await axiosInstance.put('/ai/chat/conversation/update-my', {
        id: conv.id,
        pinned: !conv.pinned,
      });
      message.success(conv.pinned ? '已取消置顶' : '已置顶对话');
      loadConversations(activeConv?.id);
    } catch (err: any) {
      message.error(err?.message || '置顶操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/ai/chat/conversation/delete-my/${id}`);
      message.success('对话已删除');
      loadConversations(activeConv?.id === id ? null : activeConv?.id);
    } catch (err: any) {
      message.error(err?.message || '删除对话失败');
    }
  };

  return (
    <Row gutter={16}>
      <Col xs={24} md={8} lg={7}>
        <div style={{ border: '1px solid #f0f0f0', borderRadius: 8, padding: 12, height: 600, display: 'flex', flexDirection: 'column' }}>
          <Space style={{ marginBottom: 12, justifyContent: 'space-between', width: '100%' }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingConv(null); setModalOpen(true); }}>
              新建对话
            </Button>
            <Button icon={<ReloadOutlined />} onClick={() => loadConversations(activeConv?.id)}>刷新</Button>
          </Space>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <Spin spinning={loading}>
              {conversations.length === 0 ? (
                <Empty description="暂无会话" style={{ marginTop: 80 }} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {conversations.map((conv) => {
                    const selected = activeConv?.id === conv.id;
                    return (
                      <div
                        key={conv.id}
                        onClick={() => handleSelectConv(conv)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 6,
                          cursor: 'pointer',
                          border: selected ? '1px solid #1677ff' : '1px solid #f0f0f0',
                          background: selected ? '#e6f4ff' : '#fff',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {conv.pinned && <PushpinFilled style={{ color: '#faad14', marginRight: 4 }} />}
                            {conv.title}
                          </span>
                          <Space size={2} onClick={(e) => e.stopPropagation()}>
                            <Tooltip title={conv.pinned ? '取消置顶' : '置顶'}>
                              <Button type="text" size="small" icon={conv.pinned ? <PushpinFilled style={{ color: '#faad14' }} /> : <PushpinOutlined />} onClick={(e) => handleTogglePin(conv, e)} />
                            </Tooltip>
                            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditingConv(conv); setModalOpen(true); }} />
                            <Popconfirm title="确认删除该对话及其消息？" onConfirm={() => handleDelete(conv.id)}>
                              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                          </Space>
                        </div>
                        <div style={{ marginTop: 4 }}>
                          {conv.model && <Tag style={{ fontSize: 11 }}>{conv.model}</Tag>}
                          {conv.knowledgeId && <Tag color="cyan" style={{ fontSize: 11 }}>RAG #{conv.knowledgeId}</Tag>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Spin>
          </div>
        </div>
      </Col>

      <Col xs={24} md={16} lg={17}>
        <div style={{ border: '1px solid #f0f0f0', borderRadius: 8, padding: 16 }}>
          <ChatMessagePane
            conversation={activeConv}
            knowledges={knowledges}
            onEditConversation={(conv) => { setEditingConv(conv); setModalOpen(true); }}
          />
        </div>
      </Col>

      <ConversationModal
        open={modalOpen}
        editing={editingConv}
        models={models}
        roles={myRoles}
        knowledges={knowledges}
        onCancel={() => setModalOpen(false)}
        onSuccess={(conv) => {
          setModalOpen(false);
          loadConversations(conv.id);
        }}
      />
    </Row>
  );
};
