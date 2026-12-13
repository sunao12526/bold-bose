'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { App, Card, Tabs } from 'antd';
import { MessageOutlined, RobotOutlined, TeamOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  AiChatConversationRecord,
  AiChatRoleRecord,
  SimpleAiKnowledge,
  SimpleAiModel,
} from './types';
import { ChatTab } from './ChatTab';
import { RoleTab } from './RoleTab';

type TabKey = 'chat' | 'role';

export default function AiChatPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<TabKey>('chat');
  const [models, setModels] = useState<SimpleAiModel[]>([]);
  const [knowledges, setKnowledges] = useState<SimpleAiKnowledge[]>([]);
  const [externalConvId, setExternalConvId] = useState<number | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [mRes, kRes] = await Promise.all([
        axiosInstance.get<SimpleAiModel[]>('/ai/model/simple-list', { params: { type: 1 } }),
        axiosInstance.get<SimpleAiKnowledge[]>('/ai/knowledge/simple-list'),
      ]);
      setModels(Array.isArray(mRes.data) ? mRes.data : []);
      setKnowledges(Array.isArray(kRes.data) ? kRes.data : []);
    } catch {
      // 忽略辅助下拉加载失败
    }
  }, []);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const handleStartChatWithRole = async (role: AiChatRoleRecord) => {
    try {
      const res = await axiosInstance.post<AiChatConversationRecord>(
        '/ai/chat/conversation/create-my',
        { roleId: role.id, title: `与 ${role.name} 对话` },
      );
      message.success(`已基于角色「${role.name}」创建新会话`);
      setExternalConvId(res.data.id);
      setActiveTab('chat');
    } catch (err: any) {
      message.error(err?.message || '创建角色会话失败');
    }
  };

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <MessageOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          AI 角色与对话管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          维护可复用的 AI 聊天角色模板，开展多会话在线问答、SSE 流式输出及知识库 RAG 检索增强对话。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'chat',
              label: (
                <span>
                  <RobotOutlined /> 在线对话工作台
                </span>
              ),
              children: (
                <ChatTab
                  active={activeTab === 'chat'}
                  models={models}
                  knowledges={knowledges}
                  externalConvId={externalConvId}
                />
              ),
            },
            {
              key: 'role',
              label: (
                <span>
                  <TeamOutlined /> AI 角色管理
                </span>
              ),
              children: (
                <RoleTab
                  active={activeTab === 'role'}
                  models={models}
                  onStartChatWithRole={handleStartChatWithRole}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
