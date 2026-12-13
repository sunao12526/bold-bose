'use client';

import React, { useState } from 'react';
import { Button, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { COMMON_STATUS_OPTIONS, FmsAccountSet } from './types';
import { AccountSetModal } from './AccountSetModal';

interface Props {
  accountSets: FmsAccountSet[];
  selectedSetId?: number;
  loading: boolean;
  onSelectSet: (id: number) => void;
  onRefresh: (selectId?: number) => void;
}

export const AccountSetTab: React.FC<Props> = ({
  accountSets,
  selectedSetId,
  loading,
  onSelectSet,
  onRefresh,
}) => {
  const [modalOpen, setModalOpen] = useState(false);

  const columns: ColumnsType<FmsAccountSet> = [
    {
      title: '账套名称',
      dataIndex: 'name',
      key: 'name',
      render: (val: string, record) => (
        <Space>
          <Typography.Text strong>{val}</Typography.Text>
          {record.id === selectedSetId && (
            <Tag color="blue" icon={<CheckCircleOutlined />}>
              当前操作
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: '核算企业',
      dataIndex: 'companyName',
      key: 'companyName',
    },
    {
      title: '启用期间',
      dataIndex: 'startPeriod',
      key: 'startPeriod',
      width: 110,
      render: (val: string) => <Tag>{val}</Tag>,
    },
    {
      title: '当前期间',
      dataIndex: 'currentPeriod',
      key: 'currentPeriod',
      width: 110,
      render: (val: string) => <Tag color="processing">{val}</Tag>,
    },
    {
      title: '本位币',
      dataIndex: 'baseCurrency',
      key: 'baseCurrency',
      width: 90,
      render: (val: string) => <Tag color="gold">{val}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (val: string) => {
        const opt = COMMON_STATUS_OPTIONS.find((item) => item.value === val);
        return <Tag color={opt?.color || 'default'}>{opt?.label || val}</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-'),
    },
    {
      title: '操作',
      key: 'action',
      width: 130,
      render: (_, record) => (
        <Button
          type={record.id === selectedSetId ? 'default' : 'link'}
          size="small"
          disabled={record.id === selectedSetId}
          onClick={() => onSelectSet(record.id)}
        >
          {record.id === selectedSetId ? '已选中' : '切换至此账套'}
        </Button>
      ),
    },
  ];

  return (
    <>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Typography.Text type="secondary">
          共 {accountSets.length} 个财务账套。选中账套后可在其他页签维护其会计科目、币别与凭证字。
        </Typography.Text>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => onRefresh()} loading={loading}>
            刷新
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
            新建账套
          </Button>
        </Space>
      </div>

      <Table<FmsAccountSet>
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={accountSets}
        pagination={false}
        size="middle"
      />

      <AccountSetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={(created) => onRefresh(created?.id)}
      />
    </>
  );
};
