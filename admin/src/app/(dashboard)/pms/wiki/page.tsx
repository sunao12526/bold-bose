'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Col, Row, Statistic, Tabs } from 'antd';
import { BookOutlined, DeleteOutlined, FileTextOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { PmsKnowledgeDoc, PmsKnowledgeLibrary, SimpleUser } from './types';
import { WikiDocsTab } from './WikiDocsTab';
import { RecycleBinTab } from './RecycleBinTab';
import { LibraryModal } from './LibraryModal';
import { DocModal } from './DocModal';
import { DocReaderDrawer } from './DocReaderDrawer';

export default function PmsWikiPage() {
  const [activeKey, setActiveKey] = useState('docs');
  const [libraries, setLibraries] = useState<PmsKnowledgeLibrary[]>([]);
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [selectedLibraryId, setSelectedLibraryId] = useState<number | undefined>(undefined);
  const [siblingDocs, setSiblingDocs] = useState<PmsKnowledgeDoc[]>([]);

  const [docCount, setDocCount] = useState(0);
  const [recycleCount, setRecycleCount] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

  const [libModalOpen, setLibModalOpen] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<PmsKnowledgeDoc | null>(null);
  const [docDefaultLibId, setDocDefaultLibId] = useState<number | undefined>(undefined);
  const [docDefaultParentId, setDocDefaultParentId] = useState<number>(0);
  const [readingDocId, setReadingDocId] = useState<number | null>(null);

  const loadAuxData = useCallback(async () => {
    const [libRes, userRes, activeRes, recycleRes] = await Promise.allSettled([
      axiosInstance.get('/pms/knowledge/library/list'),
      axiosInstance.get('/system/user', { params: { page: 1, pageSize: 100 } }),
      axiosInstance.get('/pms/knowledge/doc/page', { params: { page: 1, pageSize: 1 } }),
      axiosInstance.get('/pms/knowledge/doc/recycle-page', { params: { page: 1, pageSize: 1 } }),
    ]);
    if (libRes.status === 'fulfilled') {
      const libs: PmsKnowledgeLibrary[] = Array.isArray(libRes.value.data) ? libRes.value.data : [];
      setLibraries(libs);
    }
    if (userRes.status === 'fulfilled') {
      setUsers(userRes.value.data?.items || []);
    }
    if (activeRes.status === 'fulfilled') {
      setDocCount(activeRes.value.data?.total ?? 0);
    }
    if (recycleRes.status === 'fulfilled') {
      setRecycleCount(recycleRes.value.data?.total ?? 0);
    }
  }, []);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  const handleDataChanged = useCallback(() => {
    setRefreshTick((t) => t + 1);
    loadAuxData();
  }, [loadAuxData]);

  const handleOpenCreateDoc = useCallback((libId?: number, parentId = 0) => {
    setEditingDoc(null);
    setDocDefaultLibId(libId);
    setDocDefaultParentId(parentId);
    setDocModalOpen(true);
  }, []);

  const handleOpenEditDoc = useCallback((doc: PmsKnowledgeDoc) => {
    setReadingDocId(null);
    setEditingDoc(doc);
    setDocDefaultLibId(doc.libraryId);
    setDocDefaultParentId(doc.parentId ?? 0);
    setDocModalOpen(true);
  }, []);

  const handleCreateChildDoc = useCallback((parentDoc: PmsKnowledgeDoc) => {
    setReadingDocId(null);
    setEditingDoc(null);
    setDocDefaultLibId(parentDoc.libraryId);
    setDocDefaultParentId(parentDoc.id);
    setDocModalOpen(true);
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="知识库空间数"
              value={libraries.length}
              prefix={<BookOutlined style={{ color: '#1677ff' }} />}
              suffix="个"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="有效知识文档"
              value={docCount}
              prefix={<FileTextOutlined style={{ color: '#52c41a' }} />}
              suffix="篇"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="回收站文档"
              value={recycleCount}
              prefix={<DeleteOutlined style={{ color: '#ff4d4f' }} />}
              suffix="篇"
            />
          </Card>
        </Col>
      </Row>

      <Card title="团队知识库与回收站">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'docs',
              label: '知识库与文档',
              children: (
                <WikiDocsTab
                  active={activeKey === 'docs'}
                  refreshTick={refreshTick}
                  libraries={libraries}
                  selectedLibraryId={selectedLibraryId}
                  onSelectLibrary={setSelectedLibraryId}
                  onCreateLibrary={() => setLibModalOpen(true)}
                  onCreateDoc={handleOpenCreateDoc}
                  onEditDoc={handleOpenEditDoc}
                  onReadDoc={(id) => setReadingDocId(id)}
                  onTreeDocsLoaded={setSiblingDocs}
                  onDataChanged={handleDataChanged}
                />
              ),
            },
            {
              key: 'recycle',
              label: `文档回收站 (${recycleCount})`,
              children: (
                <RecycleBinTab
                  active={activeKey === 'recycle'}
                  refreshTick={refreshTick}
                  libraries={libraries}
                  users={users}
                  onDataChanged={handleDataChanged}
                />
              ),
            },
          ]}
        />
      </Card>

      <LibraryModal
        open={libModalOpen}
        onClose={() => setLibModalOpen(false)}
        onSuccess={handleDataChanged}
      />
      <DocModal
        open={docModalOpen}
        editing={editingDoc}
        libraries={libraries}
        siblingDocs={siblingDocs}
        defaultLibraryId={docDefaultLibId ?? selectedLibraryId}
        defaultParentId={docDefaultParentId}
        onClose={() => setDocModalOpen(false)}
        onSuccess={handleDataChanged}
      />
      <DocReaderDrawer
        open={Boolean(readingDocId)}
        docId={readingDocId}
        libraries={libraries}
        users={users}
        onClose={() => setReadingDocId(null)}
        onEdit={handleOpenEditDoc}
        onCreateChild={handleCreateChildDoc}
        onChanged={handleDataChanged}
      />
    </div>
  );
}
