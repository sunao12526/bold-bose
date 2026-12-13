'use client';

import React, { useMemo, useState } from 'react';
import {
  App,
  Button,
  Empty,
  Input,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  BALANCE_DIR_OPTIONS,
  buildSubjectTree,
  COMMON_STATUS_OPTIONS,
  FmsSubject,
  FmsSubjectTreeNode,
  formatFen,
  SUBJECT_CATEGORY_OPTIONS,
} from './types';
import { STANDARD_SUBJECT_PRESETS } from './standardSubjects';
import { SubjectModal } from './SubjectModal';

interface Props {
  accountSetId?: number;
  subjects: FmsSubject[];
  loading: boolean;
  onRefresh: () => void;
}

export const SubjectTab: React.FC<Props> = ({ accountSetId, subjects, loading, onRefresh }) => {
  const { message } = App.useApp();
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>(undefined);
  const [keyword, setKeyword] = useState('');
  const [treeMode, setTreeMode] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FmsSubject | null>(null);
  const [defaultParent, setDefaultParent] = useState<FmsSubject | null>(null);
  const [initializing, setInitializing] = useState(false);

  const filteredList = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return subjects.filter((s) => {
      if (categoryFilter !== undefined && s.category !== categoryFilter) return false;
      if (kw && !s.code.toLowerCase().includes(kw) && !s.name.toLowerCase().includes(kw)) {
        return false;
      }
      return true;
    });
  }, [subjects, categoryFilter, keyword]);

  const dataSource = useMemo<FmsSubjectTreeNode[]>(() => {
    return treeMode ? buildSubjectTree(filteredList) : filteredList;
  }, [filteredList, treeMode]);

  const totals = useMemo(() => {
    let debitInit = 0;
    let creditInit = 0;
    filteredList.forEach((s) => {
      if (s.balanceDir === 1) debitInit += s.initialBalance;
      else creditInit += s.initialBalance;
    });
    return { debitInit, creditInit };
  }, [filteredList]);

  const handleInitStandard = async () => {
    if (!accountSetId) return;
    setInitializing(true);
    try {
      const existingCodes = new Set(subjects.map((s) => s.code));
      const toCreate = STANDARD_SUBJECT_PRESETS.filter((p) => !existingCodes.has(p.code));
      if (toCreate.length === 0) {
        message.info('常用标准科目已全部存在，无需重复初始化');
        return;
      }
      let created = 0;
      for (const preset of toCreate) {
        await axiosInstance.post('/fms/subject', {
          accountSetId,
          code: preset.code,
          name: preset.name,
          category: preset.category,
          balanceDir: preset.balanceDir,
          initialBalance: 0,
          parentId: 0,
        });
        created += 1;
      }
      message.success(`成功初始化 ${created} 个标准会计科目`);
      onRefresh();
    } catch (err: any) {
      message.error(err?.message || '初始化标准科目失败');
      onRefresh();
    } finally {
      setInitializing(false);
    }
  };

  if (!accountSetId) {
    return <Empty description="请先在上方选择或新建财务账套" />;
  }

  const columns: ColumnsType<FmsSubjectTreeNode> = [
    { title: '科目编码', dataIndex: 'code', key: 'code', width: 150 },
    { title: '科目名称', dataIndex: 'name', key: 'name' },
    {
      title: '科目分类',
      dataIndex: 'category',
      key: 'category',
      width: 120,
      render: (val: number) => {
        const opt = SUBJECT_CATEGORY_OPTIONS.find((item) => item.value === val);
        return <Tag color={opt?.color || 'default'}>{opt?.label || val}</Tag>;
      },
    },
    {
      title: '余额方向',
      dataIndex: 'balanceDir',
      key: 'balanceDir',
      width: 100,
      render: (val: number) => {
        const opt = BALANCE_DIR_OPTIONS.find((item) => item.value === val);
        return <Tag color={opt?.color || 'default'}>{opt?.label || val}</Tag>;
      },
    },
    {
      title: '期初余额（元）',
      dataIndex: 'initialBalance',
      key: 'initialBalance',
      width: 160,
      align: 'right',
      render: (val: number) => <Typography.Text strong>{formatFen(val)}</Typography.Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 85,
      render: (val: string) => {
        const opt = COMMON_STATUS_OPTIONS.find((item) => item.value === val);
        return <Tag color={opt?.color || 'default'}>{opt?.label || val}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditing(record);
              setDefaultParent(null);
              setModalOpen(true);
            }}
          >
            编辑
          </Button>
          <Button
            type="link"
            size="small"
            onClick={() => {
              setEditing(null);
              setDefaultParent(record);
              setModalOpen(true);
            }}
          >
            增下级
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <Space wrap>
          <Select
            allowClear
            style={{ width: 150 }}
            placeholder="全部科目分类"
            value={categoryFilter}
            onChange={(v) => setCategoryFilter(v)}
            options={SUBJECT_CATEGORY_OPTIONS.map(({ value, label }) => ({ value, label }))}
          />
          <Input.Search
            allowClear
            style={{ width: 220 }}
            placeholder="搜索科目编码或名称"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Space size={6}>
            <Typography.Text type="secondary">树形视图</Typography.Text>
            <Switch checked={treeMode} onChange={setTreeMode} size="small" />
          </Space>
        </Space>
        <Space wrap>
          <Popconfirm
            title="初始化标准会计科目？"
            description="将自动跳过已有编码，补齐企业会计准则常用一级科目。"
            onConfirm={handleInitStandard}
          >
            <Button icon={<ThunderboltOutlined />} loading={initializing}>
              初始化标准科目
            </Button>
          </Popconfirm>
          <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={loading}>
            刷新
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null);
              setDefaultParent(null);
              setModalOpen(true);
            }}
          >
            新增科目
          </Button>
        </Space>
      </div>

      <Table<FmsSubjectTreeNode>
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={dataSource}
        pagination={false}
        size="middle"
        expandable={{ defaultExpandAllRows: true }}
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={4}>
              <Typography.Text strong>
                当前展示 {filteredList.length} 个科目｜借方期初合计 {formatFen(totals.debitInit)}，贷方期初合计 {formatFen(totals.creditInit)}
              </Typography.Text>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={4} align="right">
              <Tag color={totals.debitInit === totals.creditInit ? 'success' : 'warning'}>
                {totals.debitInit === totals.creditInit
                  ? '期初借贷平衡'
                  : `差额 ${formatFen(totals.debitInit - totals.creditInit)}`}
              </Tag>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={5} colSpan={2} />
          </Table.Summary.Row>
        )}
      />

      <SubjectModal
        open={modalOpen}
        accountSetId={accountSetId}
        editing={editing}
        defaultParent={defaultParent}
        subjects={subjects}
        onClose={() => setModalOpen(false)}
        onSuccess={onRefresh}
      />
    </>
  );
};
