'use client';

import React, { useMemo, useState } from 'react';
import { Alert, App, Button, Card, Col, Input, Row, Select, Space, Tree } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { ApartmentOutlined, CopyOutlined, CustomerServiceOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { AiWriteRecord, SimpleAiModel } from './types';

interface Props {
  chatModels: SimpleAiModel[];
}

function parseMarkdownToTree(markdown: string): DataNode[] {
  const lines = (markdown || '')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  const rootNodes: DataNode[] = [];
  const stack: Array<{ level: number; node: DataNode }> = [];

  lines.forEach((line, idx) => {
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    const bulletMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
    let level = 1;
    let title = line.trim();
    if (headingMatch) {
      level = headingMatch[1].length;
      title = headingMatch[2].trim();
    } else if (bulletMatch) {
      level = 4 + Math.floor(bulletMatch[1].length / 2);
      title = bulletMatch[2].trim();
    }
    const node: DataNode = { key: `n-${idx}`, title, children: [] };
    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }
    if (stack.length === 0) {
      rootNodes.push(node);
    } else {
      const parent = stack[stack.length - 1].node;
      parent.children = parent.children || [];
      parent.children.push(node);
    }
    stack.push({ level, node });
  });
  return rootNodes;
}

export const MindMapMusicTab: React.FC<Props> = ({ chatModels }) => {
  const { message } = App.useApp();
  const [modelId, setModelId] = useState<number | undefined>();
  const [mindTopic, setMindTopic] = useState('');
  const [mindLoading, setMindLoading] = useState(false);
  const [mindResult, setMindResult] = useState('');

  const [musicTheme, setMusicTheme] = useState('');
  const [musicStyle, setMusicStyle] = useState('国风流行 / 温暖治愈');
  const [musicLoading, setMusicLoading] = useState(false);
  const [musicResult, setMusicResult] = useState('');

  const treeData = useMemo(() => parseMarkdownToTree(mindResult), [mindResult]);

  const handleGenerateMindMap = async () => {
    if (!mindTopic.trim()) {
      message.warning('请输入思维导图主题');
      return;
    }
    setMindLoading(true);
    try {
      const res = await axiosInstance.post<AiWriteRecord>('/ai/write/generate', {
        type: 1,
        modelId: modelId ?? null,
        format: 2,
        language: 1,
        prompt: `请围绕主题「${mindTopic.trim()}」输出标准 Markdown 层级思维导图大纲（仅使用 # / ## / ### 和 - 列表，包含核心分支与二级要点）。`,
      });
      setMindResult(res.data?.generatedContent || '');
      message.success('思维导图大纲已生成（同步保存至 AI 写作记录）');
    } catch (err: any) {
      message.error(err?.message || '生成思维导图失败');
    } finally {
      setMindLoading(false);
    }
  };

  const handleGenerateLyrics = async () => {
    if (!musicTheme.trim()) {
      message.warning('请输入歌曲主题或灵感描述');
      return;
    }
    setMusicLoading(true);
    try {
      const res = await axiosInstance.post<AiWriteRecord>('/ai/write/generate', {
        type: 1,
        modelId: modelId ?? null,
        format: 4,
        language: 1,
        prompt: `请根据主题「${musicTheme.trim()}」和音乐风格「${musicStyle}」创作完整歌词（含[主歌]/[副歌]/[尾声]结构）以及适配 Suno/Udio 的英文编曲风格提示词。`,
      });
      setMusicResult(res.data?.generatedContent || '');
      message.success('歌词与编曲提示词已生成（同步保存至 AI 写作记录）');
    } catch (err: any) {
      message.error(err?.message || '生成歌词与编曲提示词失败');
    } finally {
      setMusicLoading(false);
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success('已复制到剪贴板');
    } catch {
      message.warning('复制失败');
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <span>生成所用对话模型：</span>
        <Select
          allowClear
          placeholder="默认自动选用启用对话模型"
          style={{ width: 260 }}
          value={modelId}
          onChange={setModelId}
          options={chatModels.map((m) => ({ label: `${m.name} (${m.model})`, value: m.id }))}
        />
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<span><ApartmentOutlined /> AI 思维导图大纲</span>} size="small">
            <Input.TextArea
              rows={3}
              value={mindTopic}
              onChange={(e) => setMindTopic(e.target.value)}
              placeholder="输入需要拆解的思维导图主题，如：企业级 AI 知识库落地规划"
            />
            <Space style={{ marginTop: 10, marginBottom: 12 }}>
              <Button type="primary" icon={<ThunderboltOutlined />} loading={mindLoading} onClick={handleGenerateMindMap}>
                生成思维导图
              </Button>
              {mindResult && (
                <Button icon={<CopyOutlined />} onClick={() => copyText(mindResult)}>复制 Markdown</Button>
              )}
            </Space>
            {mindResult && (
              <div style={{ background: '#fafafa', padding: 12, borderRadius: 6, maxHeight: 360, overflowY: 'auto' }}>
                {treeData.length > 0 ? <Tree defaultExpandAll treeData={treeData} /> : <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{mindResult}</pre>}
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title={<span><CustomerServiceOutlined /> AI 音乐歌词与编曲提示词</span>} size="small">
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 12 }}
              message="当前后端创作服务已接入 AI 写作（/ai/write）与 AI 绘图（/ai/image），暂未提供独立音频合成接口；本栏基于对话模型真实生成歌词与编曲提示词。"
            />
            <Space direction="vertical" style={{ width: '100%' }}>
              <Input value={musicStyle} onChange={(e) => setMusicStyle(e.target.value)} placeholder="音乐风格，如：轻快流行 / 电子 Synthwave / 国风民谣" />
              <Input.TextArea rows={3} value={musicTheme} onChange={(e) => setMusicTheme(e.target.value)} placeholder="描述歌曲主题、情绪与场景..." />
              <Space>
                <Button type="primary" icon={<ThunderboltOutlined />} loading={musicLoading} onClick={handleGenerateLyrics}>
                  生成歌词与编曲方案
                </Button>
                {musicResult && (
                  <Button icon={<CopyOutlined />} onClick={() => copyText(musicResult)}>复制歌词</Button>
                )}
              </Space>
              {musicResult && (
                <div style={{ background: '#fafafa', padding: 12, borderRadius: 6, whiteSpace: 'pre-wrap', maxHeight: 300, overflowY: 'auto', lineHeight: 1.7 }}>
                  {musicResult}
                </div>
              )}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};
