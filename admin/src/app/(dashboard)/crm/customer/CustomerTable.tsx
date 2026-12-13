'use client';

import React, { useEffect, useState } from 'react';
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, Tooltip, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined, EditOutlined, InboxOutlined, LockOutlined, MessageOutlined, PlusOutlined, SwapOutlined, UnlockOutlined, UserAddOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { CustomerModal } from './CustomerModal';
import { FollowUpDrawer } from './FollowUpDrawer';
import { BIZ_TYPE, fmtTime, levelLabel, sourceLabel, useCrmTable } from './shared';

/**
 * 客户列表 Tab
 * - pool=false：全部客户（后端未提供「仅我的客户」过滤，列表含公海客户并以标签标识）
 * - pool=true ：公海客户（GET /crm/customer/page?pool=true，ownerUserId 为空）
 */
export const CustomerTable: React.FC<{ pool: boolean; active: boolean; refreshTick?: number; onMutated?: () => void }> = ({
  pool,
  active,
  refreshTick = 0,
  onMutated,
}) => {
  const { items, loading, reload, search, pagination } = useCrmTable(
    '/crm/customer/page',
    active,
    pool ? { pool: true } : {},
  );
  const [filterForm] = Form.useForm();
  const [transferForm] = Form.useForm();
  const [editing, setEditing] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [transferRow, setTransferRow] = useState<any>(null);
  const [transferSaving, setTransferSaving] = useState(false);
  const [followRow, setFollowRow] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    if (active && refreshTick > 0) reload();
  }, [active, refreshTick, reload]);

  const handleSearch = (v: any) =>
    search({
      name: v.name,
      mobile: v.mobile,
      // 后端 z.coerce.boolean() 会把 'false' 也转为 true，故只在“已成交”时传参
      ...(v.dealStatus === 'true' ? { dealStatus: true } : {}),
      ...(pool ? { pool: true } : {}),
    });

  const call = async (fn: () => Promise<any>, okMsg: string, failMsg: string) => {
    try {
      await fn();
      if (okMsg) message.success(okMsg);
      setSelectedIds([]);
      reload();
      onMutated?.();
    } catch (err: any) {
      message.error(err?.message || failMsg);
    }
  };

  const receive = (ids: number[]) =>
    call(async () => {
      const res = await axiosInstance.put('/crm/customer/receive', { ids });
      message.success(`成功领取 ${res.data?.receivedCount ?? ids.length} 个客户`);
    }, '', '领取失败');

  const openTransfer = (row: any) => {
    setTransferRow(row);
    transferForm.resetFields();
    transferForm.setFieldsValue({ ownerUserId: row.ownerUserId ?? undefined });
  };

  const handleTransferSubmit = async (values: { ownerUserId: number }) => {
    if (!transferRow) return;
    setTransferSaving(true);
    try {
      await axiosInstance.put(`/crm/customer/${transferRow.id}`, { ownerUserId: values.ownerUserId });
      message.success('客户负责人已转移');
      setTransferRow(null);
      reload();
      onMutated?.();
    } catch (err: any) {
      message.error(err?.message || '转移失败');
    } finally {
      setTransferSaving(false);
    }
  };

  const columns: ColumnsType<any> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '客户名称', dataIndex: 'name', width: 200, ellipsis: true,
      render: (v: string, r: any) => (
        <Space size={4}>
          <b>{v}</b>
          {r.lockStatus && <LockOutlined style={{ color: '#fa541c' }} />}
        </Space>
      ),
    },
    { title: '手机', dataIndex: 'mobile', width: 130, render: (v: string) => v || '-' },
    { title: '邮箱', dataIndex: 'email', width: 170, ellipsis: true, render: (v: string) => v || '-' },
    {
      title: '级别', dataIndex: 'level', width: 90,
      render: (v: number) => { const l = levelLabel(v); return l ? <Tag color={l.color}>{l.label.slice(0, 1)} 级</Tag> : '-'; },
    },
    { title: '来源', dataIndex: 'source', width: 100, render: (v: number) => sourceLabel(v) || '-' },
    {
      title: '归属', dataIndex: 'ownerUserId', width: 100,
      render: (v: number | null) => (v ? `用户 #${v}` : <Tag color="purple">公海</Tag>),
    },
    {
      title: '成交', dataIndex: 'dealStatus', width: 85,
      render: (v: boolean) => (
        <Tooltip title={v ? '已通过赢单商机或合同审批成交' : '关联商机赢单或合同审批通过后自动成交'}>
          <Tag color={v ? 'success' : 'default'}>{v ? '已成交' : '未成交'}</Tag>
        </Tooltip>
      ),
    },
    { title: '锁定', dataIndex: 'lockStatus', width: 80, render: (v: boolean) => (v ? <Tag color="volcano">已锁定</Tag> : <Tag>未锁定</Tag>) },
    { title: '领取时间', dataIndex: 'ownerTime', width: 150, render: fmtTime },
    { title: '最后联系', dataIndex: 'contactLastTime', width: 150, render: fmtTime },
    { title: '下次联系', dataIndex: 'contactNextTime', width: 150, render: fmtTime },
    {
      title: '操作', key: 'actions', fixed: 'right', width: pool ? 260 : 410,
      render: (_, r) => (
        <Space size={0} wrap>
          {!r.ownerUserId && (
            <Popconfirm title="确认领取该客户？" onConfirm={() => receive([r.id])}>
              <Button type="link" size="small" icon={<UserAddOutlined />}>领取</Button>
            </Popconfirm>
          )}
          <Button type="link" size="small" icon={<MessageOutlined />} onClick={() => setFollowRow(r)}>跟进</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>编辑</Button>
          {r.ownerUserId && (
            <>
              <Button type="link" size="small" icon={<SwapOutlined />} onClick={() => openTransfer(r)}>转移</Button>
              <Button type="link" size="small" icon={r.lockStatus ? <UnlockOutlined /> : <LockOutlined />}
                onClick={() => call(() => axiosInstance.put(`/crm/customer/${r.id}/lock`), r.lockStatus ? '已解锁' : '已锁定', '操作失败')}>
                {r.lockStatus ? '解锁' : '锁定'}
              </Button>
              <Popconfirm title="确认将该客户放入公海？" description="已锁定的客户无法放入公海"
                onConfirm={() => call(() => axiosInstance.put(`/crm/customer/${r.id}/put-pool`), '已放入公海', '放入公海失败')}>
                <Button type="link" size="small" icon={<InboxOutlined />}>放入公海</Button>
              </Popconfirm>
            </>
          )}
          <Popconfirm title="确认删除该客户？" onConfirm={() => call(() => axiosInstance.delete(`/crm/customer/${r.id}`), '已删除', '删除失败')}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Form form={filterForm} layout="inline" onFinish={handleSearch} style={{ marginBottom: 16, rowGap: 8 }}>
        <Form.Item name="name" label="客户名称"><Input allowClear placeholder="请输入名称" /></Form.Item>
        <Form.Item name="mobile" label="手机号"><Input allowClear placeholder="请输入手机号" /></Form.Item>
        <Form.Item name="dealStatus" label="成交状态">
          <Select allowClear style={{ width: 130 }} placeholder="全部" options={[{ value: 'true', label: '已成交' }]} />
        </Form.Item>
        <Space>
          <Button type="primary" htmlType="submit">查询</Button>
          <Button onClick={() => { filterForm.resetFields(); search(pool ? { pool: true } : {}); }}>重置</Button>
        </Space>
      </Form>
      <Space style={{ marginBottom: 12 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
          {pool ? '新增公海客户' : '新增客户'}
        </Button>
        {pool && (
          <Popconfirm title={`确认领取选中的 ${selectedIds.length} 个客户？`} disabled={!selectedIds.length} onConfirm={() => receive(selectedIds)}>
            <Button icon={<UserAddOutlined />} disabled={!selectedIds.length}>批量领取</Button>
          </Popconfirm>
        )}
      </Space>
      <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={items} pagination={pagination}
        scroll={{ x: 1800 }}
        rowSelection={pool ? { selectedRowKeys: selectedIds, onChange: (keys) => setSelectedIds(keys as number[]) } : undefined} />

      <CustomerModal open={modalOpen} record={editing} createInPool={pool} onClose={() => setModalOpen(false)} onSaved={() => { reload(); onMutated?.(); }} />
      <Modal
        forceRender
        title={`转移负责人 - ${transferRow?.name || ''}`}
        open={!!transferRow}
        confirmLoading={transferSaving}
        onCancel={() => setTransferRow(null)}
        onOk={() => transferForm.submit()}
      >
        <Form form={transferForm} layout="vertical" onFinish={handleTransferSubmit}>
          <Form.Item
            name="ownerUserId"
            label="新负责人用户 ID"
            rules={[{ required: true, message: '请输入新负责人用户 ID' }]}
          >
            <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="请输入目标用户的 ID" />
          </Form.Item>
        </Form>
      </Modal>
      <FollowUpDrawer open={!!followRow} bizType={BIZ_TYPE.CUSTOMER} bizId={followRow?.id ?? null}
        title={followRow?.name || ''} onClose={() => setFollowRow(null)} onChanged={reload} />
    </div>
  );
};
