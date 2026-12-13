'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Button, Card, Form, Input, Popconfirm, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, MessageOutlined, PlusOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { FollowUpDrawer } from '../customer/FollowUpDrawer';
import { BIZ_TYPE, CustomerSelect, fmtTime, useCrmTable, useCustomerNameMap } from '../customer/shared';
import { ContactModal, SEX_OPTIONS } from './ContactModal';

export default function CrmContactPage() {
  const { items, loading, reload, search, pagination } = useCrmTable('/crm/contact/page');
  const customerMap = useCustomerNameMap();
  const [filterForm] = Form.useForm();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [followRow, setFollowRow] = useState<any>(null);

  const handleSearch = (v: any) =>
    search({
      name: v.name,
      mobile: v.mobile,
      ...(v.customerId ? { customerId: v.customerId } : {}),
    });

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/crm/contact/${id}`);
      message.success('联系人已删除');
      reload();
    } catch (err: any) {
      message.error(err?.message || '删除联系人失败');
    }
  };

  const columns: ColumnsType<any> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '联系人姓名',
      dataIndex: 'name',
      width: 170,
      ellipsis: true,
      render: (v: string, r: any) => (
        <Space size={4}>
          <b>{v}</b>
          {r.master && <Tag color="gold">首要</Tag>}
        </Space>
      ),
    },
    {
      title: '关联客户',
      dataIndex: 'customerId',
      width: 180,
      ellipsis: true,
      render: (id: number | null) =>
        id ? (
          <Tag color="blue">{customerMap[id] || `客户 #${id}`}</Tag>
        ) : (
          <span style={{ color: '#bfbfbf' }}>未绑定</span>
        ),
    },
    { title: '职位', dataIndex: 'post', width: 120, ellipsis: true, render: (v: string) => v || '-' },
    {
      title: '性别',
      dataIndex: 'sex',
      width: 70,
      render: (v: number | null) => SEX_OPTIONS.find((s) => s.value === v)?.label || '-',
    },
    { title: '手机', dataIndex: 'mobile', width: 130, render: (v: string) => v || '-' },
    { title: '电话', dataIndex: 'telephone', width: 120, render: (v: string) => v || '-' },
    { title: '邮箱', dataIndex: 'email', width: 170, ellipsis: true, render: (v: string) => v || '-' },
    { title: '微信', dataIndex: 'wechat', width: 120, ellipsis: true, render: (v: string) => v || '-' },
    { title: '负责人', dataIndex: 'ownerUserId', width: 90, render: (v: number) => (v ? `用户 #${v}` : '-') },
    { title: '最后联系', dataIndex: 'contactLastTime', width: 150, render: fmtTime },
    { title: '下次联系', dataIndex: 'contactNextTime', width: 150, render: fmtTime },
    {
      title: '操作',
      key: 'actions',
      width: 230,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<MessageOutlined />} onClick={() => setFollowRow(r)}>
            跟进
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditing(r);
              setModalOpen(true);
            }}
          >
            编辑
          </Button>
          <Popconfirm title="确认删除该联系人？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card
        title="联系人管理"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            新增联系人
          </Button>
        }
      >
        <Form form={filterForm} layout="inline" onFinish={handleSearch} style={{ marginBottom: 16, rowGap: 8 }}>
          <Form.Item name="name" label="联系人姓名">
            <Input allowClear placeholder="请输入姓名" />
          </Form.Item>
          <Form.Item name="mobile" label="手机号">
            <Input allowClear placeholder="请输入手机号" />
          </Form.Item>
          <Form.Item name="customerId" label="关联客户">
            <CustomerSelect style={{ width: 220 }} placeholder="按关联客户筛选" />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">
              查询
            </Button>
            <Button
              onClick={() => {
                filterForm.resetFields();
                search({});
              }}
            >
              重置
            </Button>
          </Space>
        </Form>

        <Table
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={items}
          pagination={pagination}
          scroll={{ x: 1700 }}
        />
      </Card>

      <ContactModal open={modalOpen} record={editing} onClose={() => setModalOpen(false)} onSaved={reload} />
      <FollowUpDrawer
        open={!!followRow}
        bizType={BIZ_TYPE.CONTACT}
        bizId={followRow?.id ?? null}
        title={followRow?.name || ''}
        onClose={() => setFollowRow(null)}
        onChanged={reload}
      />
    </div>
  );
}
