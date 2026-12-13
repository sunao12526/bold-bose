'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Input, Space, Tag, Typography } from 'antd';
import { SafetyCertificateOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { ImSensitiveWordRecord } from './types';

interface Props {
  active: boolean;
  refreshSignal: number;
}

export const SensitiveWordTestCard: React.FC<Props> = ({ active, refreshSignal }) => {
  const [enabledWords, setEnabledWords] = useState<ImSensitiveWordRecord[]>([]);
  const [totalEnabled, setTotalEnabled] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sampleText, setSampleText] = useState('');
  const [result, setResult] = useState<{ hits: string[]; filtered: string } | null>(null);

  const loadEnabledWords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get<{ items: ImSensitiveWordRecord[]; total: number }>(
        '/im/sensitive-word/page',
        { params: { page: 1, pageSize: 100, status: 'ENABLE' } },
      );
      setEnabledWords(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotalEnabled(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch {
      // 无权限或拉取失败时保持空列表
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) loadEnabledWords();
  }, [active, refreshSignal, loadEnabledWords]);

  const handleDetect = () => {
    let filtered = sampleText;
    const hits: string[] = [];
    for (const item of enabledWords) {
      if (item.word && filtered.includes(item.word)) {
        hits.push(item.word);
        filtered = filtered.split(item.word).join(item.replaceTo || '***');
      }
    }
    setResult({ hits, filtered });
  };

  return (
    <Card
      size="small"
      title={
        <span>
          <SafetyCertificateOutlined style={{ marginRight: 6, color: '#1677ff' }} />
          文本敏感词过滤模拟检测（已加载启用词 {enabledWords.length} / {totalEnabled} 条）
        </span>
      }
      style={{ marginTop: 16, background: '#fafafa' }}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <Input.TextArea
          rows={2}
          value={sampleText}
          onChange={(e) => setSampleText(e.target.value)}
          placeholder="输入待检测的消息文本，使用与后端发送消息一致的替换规则进行预览验证..."
        />
        <Space>
          <Button type="primary" loading={loading} onClick={handleDetect} disabled={!sampleText}>
            执行文本检测
          </Button>
          <Button onClick={() => { setSampleText(''); setResult(null); }}>清空</Button>
        </Space>
        {result && (
          <Alert
            type={result.hits.length > 0 ? 'warning' : 'success'}
            showIcon
            message={
              result.hits.length > 0 ? (
                <Space wrap size={4}>
                  <span>命中 {result.hits.length} 个敏感词：</span>
                  {result.hits.map((w) => (
                    <Tag key={w} color="error">{w}</Tag>
                  ))}
                </Space>
              ) : (
                '未命中任何已启用敏感词，文本通过校验'
              )
            }
            description={
              <div>
                <Typography.Text type="secondary">过滤后输出：</Typography.Text>
                <Typography.Text code>{result.filtered}</Typography.Text>
              </div>
            }
          />
        )}
      </Space>
    </Card>
  );
};
