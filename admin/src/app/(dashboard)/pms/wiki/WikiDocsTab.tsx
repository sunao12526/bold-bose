'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Col, Input, Popconfirm, Row, Space, Table, Tag } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  LikeOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  PmsKnowledgeDoc,
  PmsKnowledgeLibrary,
  formatDateTimeStr,
} from './types';
import { LibrarySidebar } from './LibrarySidebar';

interface Props {
  active: boolean;
  refreshTick: number;
  libraries: PmsKnowledgeLibrary[];
  selectedLibraryId?: number;
  onSelectLibrary: (id?: number) => void;
  onCreateLibrary: () => void;
  onCreateDoc: (libraryId?: number, parentId?: number) => void;
  onEditDoc: (doc: PmsKnowledgeDoc) => void;
  onReadDoc: (docId: number) => void;
  onTreeDocsLoaded: (docs: PmsKnowledgeDoc[]) => void;
  onDataChanged: () => void;
}

export const WikiDocsTab: React.FC<Props> = ({
  active,
  refreshTick,
  libraries,
  selectedLibraryId,
  onSelectLibrary,
  onCreateLibrary,
  onCreateDoc,
  onEditDoc,
  onReadDoc,
  onTreeDocsLoaded,
  onDataChanged,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<PmsKnowledgeDoc[]>([]);
  const [treeDocs, setTreeDocs] = useState<PmsKnowledgeDoc[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [title, setTitle] = useState('');

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (selectedLibraryId) params.libraryId = selectedLibraryId;
      if (title.trim()) params.title = title.trim();

      const reqs: Promise<any>[] = [axiosInstance.get('/pms/knowledge/doc/page', { params })];
      if (selectedLibraryId) {
        reqs.push(
          axiosInstance.get('/pms/knowledge/doc/page', {
            params: { libraryId: selectedLibraryId, page: 1, pageSize: 100 },
          }),
        );
      }
      const [pageRes, treeRes] = await Promise.all(reqs);
      const pageItems: PmsKnowledgeDoc[] = pageRes.data?.items || [];
      setItems(pageItems);
      setTotal(pageRes.data?.total || 0);
      const allForTree: PmsKnowledgeDoc[] = treeRes ? treeRes.data?.items || [] : pageItems;
      setTreeDocs(allForTree);
      onTreeDocsLoaded(allForTree);
    } catch (err: any) {
      message.error(err?.message || '查询知识文档失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, selectedLibraryId, title, message, onTreeDocsLoaded]);

  useEffect(() => {
    if (active) loadDocs();
  }, [active, refreshTick, loadDocs]);

  const handleLike = async (doc: PmsKnowledgeDoc) => {
    try {
      await axiosInstance.put(`/pms/knowledge/doc/${doc.id}/like`);
      message.success('点赞成功');
      loadDocs();
    } catch (err: any) {
      message.error(err?.message || '点赞失败');
    }
  };

  const handleSoftDelete = async (doc: PmsKnowledgeDoc) => {
    try {
      await axiosInstance.delete(`/pms/knowledge/doc/${doc.id}`);
      message.success(`文档「${doc.title}」已移入回收站`);
      loadDocs();
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '移入回收站失败');
    }
  };

  const getLibName = (lid: number) =>
    libraries.find((l) => l.id === lid)?.name || `空间 #${lid}`;

  return (
    <Row gutter={16}>
      <Col xs={24} lg={7}>
        <LibrarySidebar
          libraries={libraries}
          selectedLibraryId={selectedLibraryId}
          treeDocs={treeDocs}
          onSelectLibrary={(id) => {
            onSelectLibrary(id);
            setPage(1);
          }}
          onCreateLibrary={onCreateLibrary}
          onSelectDoc={onReadDoc}
        />
      </Col>
      <Col xs={24} lg={17}>
        <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
          <Space wrap>
            <Input.Search
              allowClear
              placeholder="按文档标题搜索"
              style={{ width: 220 }}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setPage(1);
              }}
              onSearch={() => {
                setPage(1);
                loadDocs();
              }}
            />
            <Button icon={<ReloadOutlined />} onClick={loadDocs}>
              刷新
            </Button>
          </Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={libraries.length === 0}
            onClick={() => onCreateDoc(selectedLibraryId, 0)}
          >
            新建文档
          </Button>
        </Space>

        <Table<PmsKnowledgeDoc>
          rowKey="id"
          loading={loading}
          dataSource={items}
          scroll={{ x: 760 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 篇文档`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          columns={[
            {
              title: '文档标题',
              dataIndex: 'title',
              render: (val: string, r) => (
                <a onClick={() => onReadDoc(r.id)} style={{ fontWeight: 500 }}>
                  {val}
                </a>
              ),
            },
            {
              title: '所属空间',
              dataIndex: 'libraryId',
              width: 135,
              render: (lid: number) => <Tag>{getLibName(lid)}</Tag>,
            },
            {
              title: '浏览 / 点赞',
              key: 'stats',
              width: 120,
              render: (_, r) => `${r.viewCount} / ${r.likeCount}`,
            },
            {
              title: '更新时间',
              dataIndex: 'updatedAt',
              width: 145,
              render: (v: string) => formatDateTimeStr(v),
            },
            {
              title: '操作',
              key: 'action',
              width: 225,
              fixed: 'right',
              render: (_, r) => (
                <Space size={2}>
                  <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onReadDoc(r.id)}>
                    阅读
                  </Button>
                  <Button type="link" size="small" icon={<LikeOutlined />} onClick={() => handleLike(r)}>
                    赞
                  </Button>
                  <Button type="link" size="small" icon={<EditOutlined />} onClick={() => onEditDoc(r)}>
                    编辑
                  </Button>
                  <Popconfirm title="确认移入回收站？" onConfirm={() => handleSoftDelete(r)}>
                    <Button type="link" danger size="small" icon={<DeleteOutlined />}>
                      删除
                    </Button>
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Col>
    </Row>
  );
};
