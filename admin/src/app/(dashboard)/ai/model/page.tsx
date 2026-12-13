'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Card, Tabs } from 'antd';
import { ApiOutlined, KeyOutlined, RobotOutlined } from '@ant-design/icons';
import { ApiKeyTab } from './ApiKeyTab';
import { ModelTab } from './ModelTab';

type TabKey = 'api-key' | 'model';

export default function AiModelPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('api-key');
  const [keyRefreshSignal, setKeyRefreshSignal] = useState(0);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <ApiOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          API 密钥与模型管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          统一维护 OpenAI、DeepSeek、通义千问、Gemini、Anthropic 与本地 MOCK 模拟平台的 API 密钥及大模型配置参数。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'api-key',
              label: (
                <span>
                  <KeyOutlined /> API 密钥管理
                </span>
              ),
              children: (
                <ApiKeyTab
                  active={activeTab === 'api-key'}
                  onKeysChanged={() => setKeyRefreshSignal((n) => n + 1)}
                />
              ),
            },
            {
              key: 'model',
              label: (
                <span>
                  <RobotOutlined /> AI 模型配置
                </span>
              ),
              children: (
                <ModelTab
                  active={activeTab === 'model'}
                  keyRefreshSignal={keyRefreshSignal}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
