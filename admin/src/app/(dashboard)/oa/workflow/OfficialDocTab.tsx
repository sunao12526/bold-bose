'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Popconfirm, Segmented, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  formatDateTime,
  getDocStatusMeta,
  getUserDisplay,
  OaOfficialDoc,
  OFFICIAL_DOC_DIRECTION_OPTIONS,
  OFFICIAL_DOC_URGENCY_OPTIONS,
  SimpleUser,
} from './types';
import { OfficialDocModal } from './OfficialDocModal';
import { OfficialDocDetailDrawer } from './OfficialDocDetailDrawer';

interface Props {
  active: boolean;
  userMap: Record<number, SimpleUser>;
  onDataChanged: () => void;
}

export const OfficialDocTab: React.FC<Props> = ({ active, userMap, onDataChanged }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<OaOfficialDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [directionFilter, setDirectionFilter] = useState<number>(0); // 0=全部, 1=发文, 2=收文
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<OaOfficialDoc | null>(null);

  const loadList = useCallback(
    async (dir = directionFilter) => {
      setLoading(true);
      try {
        const res = await axiosInstance.get('/oa/official-doc/list', {
          params: dir > 0 ? { direction: dir } : undefined,
        });
        setItems(Array.isArray(res.data) ? res.data : []);
      } catch (err: any) {
        message.error(err?.message || '获取公文列表失败');
      } finally {
        setLoading(false);
      }
    },
    [directionFilter, message],
  );

  useEffect(() => {
    if (active) loadList(directionFilter);
  }, [active, directionFilter, loadList]);

  const handleDoc = async (doc: OaOfficialDoc) => {
    try {
      await axiosInstance.put(`/oa/official-doc/${doc.id}/handle`);
      message.success(doc.direction === 1 ? '公文已签发' : '公文已签收');
      setViewing(null);
      loadList(directionFilter);
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '处理公文失败');
    }
  };

  const columns: ColumnsType<OaOfficialDoc> = [
    { title: '公文字号', dataIndex: 'docNo', width: 170 },
    {
      title: '收发方向',
      dataIndex: 'direction',
      width: 90,
      render: (d: number) => {
        const m = OFFICIAL_DOC_DIRECTION_OPTIONS.find((o) => o.value === d) || { label: `方向 ${d}`, color: 'default' };
        return <Tag color={m.color}>{m.label}</Tag>;
      },
    },
    {
      title: '公文标题',
      dataIndex: 'title',
      ellipsis: true,
      render: (text: string, r) => <a onClick={() => setViewing(r)}>{text}</a>,
    },
    {
      title: '缓急程度',
      dataIndex: 'urgency',
      width: 90,
      render: (u: number) => {
        const m = OFFICIAL_DOC_URGENCY_OPTIONS.find((o) => o.value === u) || { label: `级别 ${u}`, color: 'default' };
        return <Tag color={m.color}>{m.label}</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (s: number, r) => {
        const m = getDocStatusMeta(r.direction, s);
        return <Tag color={m.color}>{m.label}</Tag>;
      },
    },
    { title: '拟稿人', dataIndex: 'creatorId', width: 130, render: (id: number) => getUserDisplay(id, userMap) },
    { title: '签发/签收时间', dataIndex: 'handleAt', width: 155, render: (v) => formatDateTime(v) },
    {
      title: '操作',
      key: 'action',
      width: 165,
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setViewing(r)}>
            查阅
          </Button>
          {r.status === 0 && (
            <Popconfirm
              title={r.direction === 1 ? '确认签发该公文？' : '确认签收该公文？'}
              onConfirm={() => handleDoc(r)}
            >
              <Button type="link" size="small" icon={<CheckCircleOutlined />}>
                {r.direction === 1 ? '签发' : '签收'}
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Segmented
            value={directionFilter}
            onChange={(val) => setDirectionFilter(Number(val))}
            options={[
              { value: 0, label: '全部公文' },
              { value: 1, label: '发文管理' },
              { value: 2, label: '收文管理' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={() => loadList(directionFilter)}>刷新</Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          拟稿公文
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        scroll={{ x: 1080 }}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 份公文` }}
      />

      <OfficialDocModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          loadList(directionFilter);
          onDataChanged();
        }}
      />
      <OfficialDocDetailDrawer
        record={viewing}
        userMap={userMap}
        onClose={() => setViewing(null)}
        onHandleDoc={handleDoc}
      />
    </div>
  );
};
