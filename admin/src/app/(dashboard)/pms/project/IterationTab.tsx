'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Empty, Popconfirm, Select, Space, Table, Tag } from 'antd';
import {
  CheckCircleOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  ITERATION_STATUS_MAP,
  PmsIteration,
  PmsProject,
  formatDateStr,
} from './types';

interface Props {
  active: boolean;
  refreshTick: number;
  projects: PmsProject[];
  selectedProjectId?: number;
  onSelectProject: (id?: number) => void;
  onOpenCreate: (projectId?: number) => void;
}

export const IterationTab: React.FC<Props> = ({
  active,
  refreshTick,
  projects,
  selectedProjectId,
  onSelectProject,
  onOpenCreate,
}) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<PmsIteration[]>([]);

  const loadIterations = useCallback(async () => {
    if (!selectedProjectId) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.get('/pms/iteration/list', {
        params: { projectId: selectedProjectId },
      });
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '获取迭代列表失败');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, message]);

  useEffect(() => {
    if (active) loadIterations();
  }, [active, refreshTick, loadIterations]);

  const handleChangeStatus = async (record: PmsIteration, status: number) => {
    try {
      await axiosInstance.put(`/pms/iteration/${record.id}/status`, { status });
      const label = ITERATION_STATUS_MAP[status]?.label || String(status);
      message.success(`迭代「${record.name}」状态已更新为${label}`);
      loadIterations();
    } catch (err: any) {
      message.error(err?.message || '更新迭代状态失败');
    }
  };

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择项目查看迭代"
            style={{ width: 260 }}
            value={selectedProjectId}
            onChange={onSelectProject}
            options={projects.map((p) => ({
              value: p.id,
              label: `${p.name} (${p.code})`,
            }))}
          />
          <Button icon={<ReloadOutlined />} onClick={loadIterations} disabled={!selectedProjectId}>
            刷新
          </Button>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => onOpenCreate(selectedProjectId)}
          disabled={projects.length === 0}
        >
          新建迭代
        </Button>
      </Space>

      {!selectedProjectId ? (
        <Empty description="请先选择一个项目以查看或规划迭代" style={{ padding: '40px 0' }} />
      ) : (
        <Table<PmsIteration>
          rowKey="id"
          loading={loading}
          dataSource={items}
          pagination={false}
          columns={[
            { title: '迭代名称', dataIndex: 'name', width: 200 },
            {
              title: '迭代目标',
              dataIndex: 'goal',
              render: (v: string | null) => v || '-',
            },
            {
              title: '起止周期',
              key: 'period',
              width: 210,
              render: (_, r) => `${formatDateStr(r.startDate)} ~ ${formatDateStr(r.endDate)}`,
            },
            {
              title: '状态',
              dataIndex: 'status',
              width: 110,
              render: (s: number) => {
                const meta = ITERATION_STATUS_MAP[s] || { label: `状态 ${s}`, color: 'default' };
                return <Tag color={meta.color}>{meta.label}</Tag>;
              },
            },
            {
              title: '状态流转操作',
              key: 'action',
              width: 220,
              render: (_, r) => (
                <Space size={4}>
                  {r.status === 0 && (
                    <Popconfirm
                      title="确认开始该迭代？"
                      onConfirm={() => handleChangeStatus(r, 1)}
                    >
                      <Button type="link" size="small" icon={<PlayCircleOutlined />}>
                        开始迭代
                      </Button>
                    </Popconfirm>
                  )}
                  {r.status === 1 && (
                    <>
                      <Popconfirm
                        title="确认将该迭代标记为已完成？"
                        onConfirm={() => handleChangeStatus(r, 2)}
                      >
                        <Button type="link" size="small" icon={<CheckCircleOutlined />}>
                          完成迭代
                        </Button>
                      </Popconfirm>
                      <Popconfirm
                        title="确认退回规划中状态？"
                        onConfirm={() => handleChangeStatus(r, 0)}
                      >
                        <Button type="link" size="small" icon={<RollbackOutlined />}>
                          退回规划
                        </Button>
                      </Popconfirm>
                    </>
                  )}
                  {r.status === 2 && (
                    <Popconfirm
                      title="确认重新开启该迭代？"
                      onConfirm={() => handleChangeStatus(r, 1)}
                    >
                      <Button type="link" size="small" icon={<PlayCircleOutlined />}>
                        重新开启
                      </Button>
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      )}
    </div>
  );
};
