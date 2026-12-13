'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Card, Col, Empty, Image, Input, Pagination, Row, Space, Spin, Tag, Tooltip } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { AiImageRecord } from './types';

interface Props {
  active: boolean;
}

export const PublicGalleryTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<AiImageRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [promptFilter, setPromptFilter] = useState('');

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (promptFilter.trim()) params.prompt = promptFilter.trim();
      const res = await axiosInstance.get<{ items: AiImageRecord[]; total: number }>(
        '/ai/image/public-page',
        { params },
      );
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载公开画廊失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, promptFilter, message]);

  useEffect(() => {
    if (active) fetchList();
  }, [active, fetchList]);

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          placeholder="按提示词检索公开作品"
          allowClear
          style={{ width: 240 }}
          value={promptFilter}
          onChange={(e) => { setPromptFilter(e.target.value); setPage(1); }}
          prefix={<SearchOutlined />}
        />
        <Button icon={<ReloadOutlined />} onClick={fetchList}>刷新</Button>
      </Space>

      <Spin spinning={loading}>
        {items.length === 0 ? (
          <Empty description="暂无已公开的 AI 绘图作品，可在“AI 绘图”页开启作品公开开关" style={{ padding: '48px 0' }} />
        ) : (
          <Row gutter={[16, 16]}>
            {items.map((item) => (
              <Col key={item.id} xs={24} sm={12} md={8} lg={6}>
                <Card
                  size="small"
                  hoverable
                  cover={
                    item.picUrl ? (
                      <div style={{ height: 180, overflow: 'hidden', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Image src={item.picUrl} alt={item.prompt} height={180} style={{ objectFit: 'cover', width: '100%' }} />
                      </div>
                    ) : null
                  }
                >
                  <Tooltip title={item.prompt}>
                    <div style={{ height: 42, overflow: 'hidden', fontSize: 13, lineHeight: '21px', marginBottom: 8 }}>
                      {item.prompt}
                    </div>
                  </Tooltip>
                  <Space wrap size={4}>
                    {item.model && <Tag color="blue">{item.model}</Tag>}
                    <Tag>{item.width}×{item.height}</Tag>
                  </Space>
                  <div style={{ marginTop: 6, fontSize: 11, color: '#8c8c8c' }}>
                    {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')}
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Spin>

      {total > 0 && (
        <div style={{ marginTop: 16, textAlign: 'right' }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            showSizeChanger
            showTotal={(t) => `共 ${t} 幅作品`}
            onChange={(p, ps) => { setPage(p); setPageSize(ps); }}
          />
        </div>
      )}
    </div>
  );
};
