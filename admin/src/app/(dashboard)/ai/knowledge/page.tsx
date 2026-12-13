'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Tabs } from 'antd';
import {
  BookOutlined,
  DatabaseOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { SimpleAiKnowledge, SimpleAiModel } from './types';
import { KnowledgeTab } from './KnowledgeTab';
import { DocumentTab } from './DocumentTab';
import { SegmentTab } from './SegmentTab';
import { RetrievalTab } from './RetrievalTab';

type TabKey = 'knowledge' | 'document' | 'segment' | 'retrieval';

export default function AiKnowledgePage() {
  const [activeTab, setActiveTab] = useState<TabKey>('knowledge');
  const [embeddingModels, setEmbeddingModels] = useState<SimpleAiModel[]>([]);
  const [knowledges, setKnowledges] = useState<SimpleAiKnowledge[]>([]);
  const [selectedKnowledgeId, setSelectedKnowledgeId] = useState<number | undefined>();
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | undefined>();

  const loadSimpleData = useCallback(async () => {
    try {
      const [mRes, kRes] = await Promise.all([
        axiosInstance.get<SimpleAiModel[]>('/ai/model/simple-list', { params: { type: 3 } }),
        axiosInstance.get<SimpleAiKnowledge[]>('/ai/knowledge/simple-list'),
      ]);
      setEmbeddingModels(Array.isArray(mRes.data) ? mRes.data : []);
      const kList = Array.isArray(kRes.data) ? kRes.data : [];
      setKnowledges(kList);
      setSelectedKnowledgeId((prev) => prev ?? kList[0]?.id);
    } catch {
      // 忽略下拉辅助数据加载失败
    }
  }, []);

  useEffect(() => {
    loadSimpleData();
  }, [loadSimpleData]);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <BookOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          AI 知识库管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          构建企业私有 RAG 知识库，支持文档上传自动文本切片、分段细粒度维护与相似度检索召回测试。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'knowledge',
              label: <span><DatabaseOutlined /> 知识库列表</span>,
              children: (
                <KnowledgeTab
                  active={activeTab === 'knowledge'}
                  embeddingModels={embeddingModels}
                  onChanged={loadSimpleData}
                  onOpenDocuments={(id) => {
                    setSelectedKnowledgeId(id);
                    setSelectedDocumentId(undefined);
                    setActiveTab('document');
                  }}
                  onOpenRetrieval={(id) => {
                    setSelectedKnowledgeId(id);
                    setActiveTab('retrieval');
                  }}
                />
              ),
            },
            {
              key: 'document',
              label: <span><FileTextOutlined /> 文档管理</span>,
              children: (
                <DocumentTab
                  active={activeTab === 'document'}
                  knowledges={knowledges}
                  knowledgeId={selectedKnowledgeId}
                  onSelectKnowledge={(id) => {
                    setSelectedKnowledgeId(id);
                    setSelectedDocumentId(undefined);
                  }}
                  onOpenSegments={(kid, did) => {
                    setSelectedKnowledgeId(kid);
                    setSelectedDocumentId(did);
                    setActiveTab('segment');
                  }}
                />
              ),
            },
            {
              key: 'segment',
              label: <span><UnorderedListOutlined /> 分段维护</span>,
              children: (
                <SegmentTab
                  active={activeTab === 'segment'}
                  knowledges={knowledges}
                  knowledgeId={selectedKnowledgeId}
                  documentId={selectedDocumentId}
                  onSelectKnowledge={setSelectedKnowledgeId}
                  onSelectDocument={setSelectedDocumentId}
                />
              ),
            },
            {
              key: 'retrieval',
              label: <span><ExperimentOutlined /> 检索召回测试</span>,
              children: (
                <RetrievalTab
                  knowledges={knowledges}
                  knowledgeId={selectedKnowledgeId}
                  onSelectKnowledge={setSelectedKnowledgeId}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
