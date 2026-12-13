'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { App, Button, Empty, Input, Popconfirm, Select, Space, Spin, Switch, Tag } from 'antd';
import { ClearOutlined, RobotOutlined, SendOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { AiChatConversationRecord, AiChatMessageRecord, SendMessageResponse, SimpleAiKnowledge } from './types';

interface Props {
  conversation: AiChatConversationRecord | null;
  knowledges: SimpleAiKnowledge[];
  onEditConversation: (conv: AiChatConversationRecord) => void;
}

export const ChatMessagePane: React.FC<Props> = ({ conversation, knowledges, onEditConversation }) => {
  const { message } = App.useApp();
  const [messages, setMessages] = useState<AiChatMessageRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [useContext, setUseContext] = useState(true);
  const [streamMode, setStreamMode] = useState(false);
  const [overrideKnowledgeId, setOverrideKnowledgeId] = useState<number | undefined>();
  const [streamingText, setStreamingText] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(async (convId: number) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<AiChatMessageRecord[]>(
        '/ai/chat/message/list-by-conversation-id',
        { params: { conversationId: convId } },
      );
      setMessages(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载对话消息失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    setStreamingText('');
    if (conversation) {
      setOverrideKnowledgeId(conversation.knowledgeId ?? undefined);
      loadMessages(conversation.id);
    } else {
      setMessages([]);
    }
  }, [conversation, loadMessages]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  const handleClear = async () => {
    if (!conversation) return;
    try {
      await axiosInstance.delete(`/ai/chat/message/delete-by-conversation-id/${conversation.id}`);
      setMessages([]);
      message.success('历史消息已清空');
    } catch (err: any) {
      message.error(err?.message || '清空消息失败');
    }
  };

  const handleSendStream = async (convId: number, content: string) => {
    const baseURL = axiosInstance.defaults.baseURL || 'http://localhost:3000/admin-api';
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const resp = await fetch(`${baseURL}/ai/chat/message/send-stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        conversationId: convId,
        content,
        useContext,
        knowledgeId: overrideKnowledgeId ?? null,
      }),
    });
    if (!resp.ok || !resp.body) throw new Error(`流式请求失败 (${resp.status})`);
    const reader = resp.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buf = '';
    let acc = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const raw of lines) {
        const line = raw.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        const parsed = JSON.parse(payload);
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.content) {
          acc += parsed.content;
          setStreamingText(acc);
        }
      }
    }
    setStreamingText('');
    await loadMessages(convId);
  };

  const handleSend = async () => {
    if (!conversation || !input.trim() || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    try {
      if (streamMode) {
        await handleSendStream(conversation.id, text);
      } else {
        const res = await axiosInstance.post<SendMessageResponse>('/ai/chat/message/send', {
          conversationId: conversation.id,
          content: text,
          useContext,
          knowledgeId: overrideKnowledgeId ?? null,
        });
        setMessages((prev) => [...prev, res.data.send, res.data.receive]);
      }
    } catch (err: any) {
      message.error(err?.message || '发送消息失败');
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  if (!conversation) {
    return (
      <div style={{ height: 560, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Empty description="请在左侧选择一个对话或点击“新建对话”开始体验" />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 600 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottom: '1px solid #f0f0f0' }}>
        <Space wrap>
          <strong style={{ fontSize: 15 }}>{conversation.title}</strong>
          {conversation.model && <Tag color="blue">{conversation.model}</Tag>}
          <Tag>上下文: {conversation.maxContexts} 轮</Tag>
        </Space>
        <Space>
          <Button size="small" icon={<SettingOutlined />} onClick={() => onEditConversation(conversation)}>会话设置</Button>
          <Popconfirm title="确认清空该会话的全部历史消息？" onConfirm={handleClear}>
            <Button size="small" danger icon={<ClearOutlined />}>清空历史</Button>
          </Popconfirm>
        </Space>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 8px', background: '#fafafa', borderRadius: 6, margin: '12px 0' }}>
        <Spin spinning={loading}>
          {messages.length === 0 && !streamingText ? (
            <Empty description="暂无消息记录，请在下方输入问题" style={{ marginTop: 120 }} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {messages.map((m) => {
                const isUser = m.type === 'user';
                return (
                  <div key={m.id} style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '80%', padding: '10px 14px', borderRadius: 8, background: isUser ? '#1677ff' : '#fff', color: isUser ? '#fff' : '#262626', border: isUser ? 'none' : '1px solid #e8e8e8' }}>
                      <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 4 }}>
                        {isUser ? <UserOutlined /> : <RobotOutlined />} {isUser ? '我' : m.model || 'AI 助手'} · {dayjs(m.createdAt).format('HH:mm:ss')}
                      </div>
                      <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.6 }}>{m.content}</div>
                      {Array.isArray(m.segmentIds) && m.segmentIds.length > 0 && (
                        <div style={{ marginTop: 6 }}>
                          <Tag color="cyan">已引用知识库分段: {m.segmentIds.map((id) => `#${id}`).join(', ')}</Tag>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {streamingText && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{ maxWidth: '80%', padding: '10px 14px', borderRadius: 8, background: '#fff', border: '1px solid #91caff', whiteSpace: 'pre-wrap' }}>
                    <div style={{ fontSize: 11, color: '#1677ff', marginBottom: 4 }}><RobotOutlined /> AI 正在流式输出...</div>
                    {streamingText}
                  </div>
                </div>
              )}
              <div ref={listEndRef} />
            </div>
          )}
        </Spin>
      </div>

      <div>
        <Space wrap style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: '#595959' }}>携带上下文:</span>
          <Switch size="small" checked={useContext} onChange={setUseContext} />
          <span style={{ fontSize: 12, color: '#595959', marginLeft: 8 }}>SSE 流式输出:</span>
          <Switch size="small" checked={streamMode} onChange={setStreamMode} />
          <Select size="small" allowClear placeholder="临时挂载知识库 (RAG)" style={{ width: 200 }} value={overrideKnowledgeId} onChange={setOverrideKnowledgeId} options={knowledges.map((k) => ({ label: k.name, value: k.id }))} />
        </Space>
        <Space.Compact style={{ width: '100%' }}>
          <Input.TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入消息内容，Ctrl/Cmd + Enter 发送"
            autoSize={{ minRows: 2, maxRows: 4 }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={handleSend} style={{ height: 'auto' }}>
            发送
          </Button>
        </Space.Compact>
      </div>
    </div>
  );
};
