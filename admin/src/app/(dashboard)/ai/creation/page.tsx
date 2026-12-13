'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Tabs } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  BulbOutlined,
  EditOutlined,
  PictureOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { SimpleAiModel } from './types';
import { WriteTab } from './WriteTab';
import { ImageTab } from './ImageTab';
import { PublicGalleryTab } from './PublicGalleryTab';
import { MindMapMusicTab } from './MindMapMusicTab';

type TabKey = 'write' | 'image' | 'gallery' | 'studio';

export default function AiCreationPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('write');
  const [chatModels, setChatModels] = useState<SimpleAiModel[]>([]);
  const [imageModels, setImageModels] = useState<SimpleAiModel[]>([]);

  const loadModels = useCallback(async () => {
    try {
      const [chatRes, imgRes] = await Promise.all([
        axiosInstance.get<SimpleAiModel[]>('/ai/model/simple-list', { params: { type: 1 } }),
        axiosInstance.get<SimpleAiModel[]>('/ai/model/simple-list', { params: { type: 2 } }),
      ]);
      setChatModels(Array.isArray(chatRes.data) ? chatRes.data : []);
      setImageModels(Array.isArray(imgRes.data) ? imgRes.data : []);
    } catch {
      // 忽略模型下拉拉取失败
    }
  }, []);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <BulbOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          AI 内容创作中心
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          提供智能写作与回复、AI 文生图、公开作品画廊，以及基于大模型的思维导图大纲与音乐歌词创作工作台。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'write',
              label: <span><EditOutlined /> AI 智能写作</span>,
              children: <WriteTab active={activeTab === 'write'} chatModels={chatModels} />,
            },
            {
              key: 'image',
              label: <span><PictureOutlined /> AI 智能绘图</span>,
              children: <ImageTab active={activeTab === 'image'} imageModels={imageModels} />,
            },
            {
              key: 'gallery',
              label: <span><AppstoreOutlined /> 公开绘图画廊</span>,
              children: <PublicGalleryTab active={activeTab === 'gallery'} />,
            },
            {
              key: 'studio',
              label: <span><ApartmentOutlined /> 思维导图与音乐创作</span>,
              children: <MindMapMusicTab chatModels={chatModels} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
