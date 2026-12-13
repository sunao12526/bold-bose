'use client';

import React, { useState } from 'react';
import { App, Button, Card, Empty, Input, InputNumber, Progress, Select, Space, Tag } from 'antd';
import { ExperimentOutlined, SearchOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { RetrievedSegmentRecord, SimpleAiKnowledge } from './types';

interface Props {
  knowledges: SimpleAiKnowledge[];
  knowledgeId?: number;
  onSelectKnowledge: (id?: number) => void;
}

export const RetrievalTab: React.FC<Props> = ({
  knowledges,
  knowledgeId,
  onSelectKnowledge,
}) => {
  const { message } = App.useApp();
  const [queryText, setQueryText] = useState('');
  const [topK, setTopK] = useState<number | null>(5);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<RetrievedSegmentRecord[]>([]);

  const handleSearch = async () => {
    if (!knowledgeId) {
      message.warning('请先选择待测试的知识库');
      return;
    }
    if (!queryText.trim()) {
      message.warning('请输入测试检索问题或关键词');
      return;
    }
    setSearching(true);
    try {
      const payload: Record<string, unknown> = {
        knowledgeId,
        content: queryText.trim(),
      };
      if (topK && topK >= 1) payload.topK = topK;
      const res = await axiosInstance.post<RetrievedSegmentRecord[]>(
        '/ai/knowledge/segment/search',
        payload,
      );
      setResults(Array.isArray(res.data) ? res.data : []);
      setSearched(true);
    } catch (err: any) {
      message.error(err?.message || '知识库检索失败');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16, background: '#fafafa' }}>
        <Space wrap style={{ marginBottom: 12 }}>
          <span>目标知识库：</span>
          <Select
            placeholder="请选择知识库"
            style={{ width: 260 }}
            value={knowledgeId}
            options={knowledges.map((k) => ({ label: `${k.name} (#${k.id})`, value: k.id }))}
            onChange={onSelectKnowledge}
          />
          <span style={{ marginLeft: 8 }}>TopK 覆盖值 (1~20)：</span>
          <InputNumber
            min={1}
            max={20}
            value={topK}
            onChange={(v) => setTopK(v)}
            placeholder="默认"
            style={{ width: 95 }}
          />
        </Space>

        <Input.TextArea
          rows={3}
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="输入用户提问或检索语句，例如：退换货需要满足什么条件？"
        />

        <div style={{ marginTop: 12 }}>
          <Button
            type="primary"
            icon={<SearchOutlined />}
            loading={searching}
            onClick={handleSearch}
          >
            执行召回测试
          </Button>
        </div>
      </Card>

      {!searched ? (
        <Empty
          image={<ExperimentOutlined style={{ fontSize: 40, color: '#bfbfbf' }} />}
          description="选择知识库并输入测试语句，验证切片命中与相似度排序结果"
          style={{ padding: '40px 0' }}
        />
      ) : results.length === 0 ? (
        <Empty description="未召回任何满足相似度阈值的分段，请尝试更换关键词或调低知识库相似度阈值" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, color: '#595959' }}>
            共召回 <strong>{results.length}</strong> 条相关分段（已按相似度从高到低排序）：
          </div>
          {results.map((seg, index) => {
            const pct = Math.min(100, Math.round((seg.score || 0) * 100));
            return (
              <Card
                key={seg.id}
                size="small"
                title={
                  <Space wrap>
                    <Tag color="blue">Rank #{index + 1}</Tag>
                    <Tag>分段 #{seg.id}</Tag>
                    <Tag color="cyan">文档 #{seg.documentId}</Tag>
                    <Tag color="purple">累计召回 {seg.retrievalCount + 1} 次</Tag>
                  </Space>
                }
                extra={
                  <Space style={{ width: 160 }}>
                    <span style={{ fontSize: 12, color: '#595959' }}>相似度</span>
                    <Progress percent={pct} size="small" style={{ width: 95, margin: 0 }} />
                  </Space>
                }
              >
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, color: '#262626' }}>
                  {seg.content}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
