'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space, Table } from 'antd';
import { DeleteOutlined, ReloadOutlined, UndoOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  PmsKnowledgeDoc,
  PmsKnowledgeLibrary,
  SimpleUser,
  formatDateTimeStr,
  formatUserLabel,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  libraries: PmsKnowledgeLibrary[];
  users: SimpleUser[];
  onDataChanged: () => void;
}

export const RecycleBinTab: React.FC<Props> = ({
  active,
  refreshTick,
  libraries,
  users,
  onDataChanged,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<PmsKnowledgeDoc[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [libraryId, setLibraryId] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState('');

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (libraryId) params.libraryId = libraryId;
      if (title.trim()) params.title = title.trim();
      const res = await axiosInstance.get('/pms/knowledge/doc/recycle-page', { params });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '查询回收站文档失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, libraryId, title, message]);

  useEffect(() => {
    if (active) loadList();
  }, [active, refreshTick, loadList]);

  const handleRestore = async (record: PmsKnowledgeDoc) => {
    try {
      await axiosInstance.put(`/pms/knowledge/doc/${record.id}/restore`);
      message.success(`文档「${record.title}」已恢复至原知识库`);
      loadList();
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '恢复文档失败');
    }
  };

  const handlePurge = async (record: PmsKnowledgeDoc) => {
    try {
      await axiosInstance.delete(`/pms/knowledge/doc/${record.id}/purge`);
      message.success(`文档「${record.title}」已彻底销毁`);
      loadList();
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '彻底销毁文档失败');
    }
  };

  const getLibName = (lid: number) =>
    libraries.find((l) => l.id === lid)?.name || `空间 #${lid}`;

  return (
    <div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          allowClear
          placeholder="按知识库空间筛选"
          style={{ width: 200 }}
          value={libraryId}
          onChange={(v) => {
            setLibraryId(v);
            setPage(1);
          }}
          options={libraries.map((l) => ({ value: l.id, label: l.name }))}
        />
        <Input.Search
          allowClear
          placeholder="搜索已删除文档标题"
          style={{ width: 220 }}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setPage(1);
          }}
          onSearch={() => {
            setPage(1);
            loadList();
          }}
        />
        <Button icon={<ReloadOutlined />} onClick={loadList}>
          刷新
        </Button>
      </Space>

      <Table<PmsKnowledgeDoc>
        rowKey="id"
        loading={loading}
        dataSource={items}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `回收站共 ${t} 篇文档`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          {
            title: '所属空间',
            dataIndex: 'libraryId',
            width: 160,
            render: (lid: number) => getLibName(lid),
          },
          { title: '文档标题', dataIndex: 'title' },
          {
            title: '创建人',
            dataIndex: 'creatorId',
            width: 140,
            render: (uid: number) => formatUserLabel(uid, users),
          },
          {
            title: '删除时间',
            dataIndex: 'deletedAt',
            width: 155,
            render: (v: string | null) => formatDateTimeStr(v),
          },
          {
            title: '操作',
            key: 'action',
            width: 200,
            render: (_, r) => (
              <Space size={4}>
                <Popconfirm title="确认从回收站恢复该文档？" onConfirm={() => handleRestore(r)}>
                  <Button type="link" size="small" icon={<UndoOutlined />}>
                    恢复
                  </Button>
                </Popconfirm>
                <Popconfirm
                  title="彻底销毁后不可恢复，确认继续？"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => handlePurge(r)}
                >
                  <Button type="link" danger size="small" icon={<DeleteOutlined />}>
                    彻底删除
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
    </div>
  );
};
