'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface TenantPackageSimple {
  id: number;
  name: string;
}

interface TenantRecord {
  id: number;
  name: string;
  contactUserId?: number | null;
  contactName: string;
  contactMobile?: string | null;
  status: 'ENABLE' | 'DISABLE';
  website?: string | null;
  packageId?: number | null;
  package?: TenantPackageSimple | null;
  expireTime: string;
  accountCount: number;
  createdAt: string;
  updatedAt: string;
}

interface TenantSearchValues {
  name?: string;
  contactName?: string;
  contactMobile?: string;
  status?: 'ENABLE' | 'DISABLE';
}

export default function TenantPage() {
  const [searchForm] = Form.useForm<TenantSearchValues>();
  const [editForm] = Form.useForm();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [records, setRecords] = useState<TenantRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<TenantSearchValues>({});

  const [packages, setPackages] = useState<TenantPackageSimple[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TenantRecord | null>(null);

  const loadPackages = useCallback(async () => {
    try {
      const res = await axiosInstance.get<TenantPackageSimple[]>(
        '/system/tenant-package/simple-list',
      );
      setPackages(Array.isArray(res.data) ? res.data : []);
    } catch {
      // 套餐列表加载失败不阻塞主表
    }
  }, []);

  const fetchList = useCallback(
    async (nextPage = page, nextPageSize = pageSize, nextFilters = filters) => {
      setLoading(true);
      try {
        const params: Record<string, unknown> = {
          page: nextPage,
          pageSize: nextPageSize,
        };
        if (nextFilters.name?.trim()) params.name = nextFilters.name.trim();
        if (nextFilters.contactName?.trim()) {
          params.contactName = nextFilters.contactName.trim();
        }
        if (nextFilters.contactMobile?.trim()) {
          params.contactMobile = nextFilters.contactMobile.trim();
        }
        if (nextFilters.status) params.status = nextFilters.status;

        const res = await axiosInstance.get<{ items: TenantRecord[]; total: number }>(
          '/system/tenant',
          { params },
        );
        setRecords(res.data?.items || []);
        setTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载租户列表失败');
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, filters],
  );

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  useEffect(() => {
    fetchList(page, pageSize, filters);
  }, [fetchList, page, pageSize, filters]);

  const handleSearch = (values: TenantSearchValues) => {
    setPage(1);
    setFilters(values);
  };

  const handleReset = () => {
    searchForm.resetFields();
    setPage(1);
    setFilters({});
  };

  const openCreateModal = () => {
    setEditingRecord(null);
    editForm.resetFields();
    editForm.setFieldsValue({
      status: 'ENABLE',
      accountCount: 100,
      expireTime: dayjs().add(1, 'year'),
    });
    loadPackages();
    setModalOpen(true);
  };

  const openEditModal = (record: TenantRecord) => {
    setEditingRecord(record);
    editForm.resetFields();
    editForm.setFieldsValue({
      name: record.name,
      contactName: record.contactName,
      contactMobile: record.contactMobile || '',
      website: record.website || '',
      packageId: record.packageId ?? undefined,
      accountCount: record.accountCount,
      expireTime: record.expireTime ? dayjs(record.expireTime) : undefined,
      status: record.status,
    });
    loadPackages();
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await editForm.validateFields();
      setSubmitting(true);

      const basePayload: Record<string, unknown> = {
        name: values.name.trim(),
        contactName: values.contactName.trim(),
        contactMobile: values.contactMobile?.trim() || null,
        website: values.website?.trim() || null,
        packageId: values.packageId ? Number(values.packageId) : null,
        accountCount: Number(values.accountCount || 100),
        expireTime: values.expireTime ? values.expireTime.toISOString() : new Date().toISOString(),
        status: values.status || 'ENABLE',
      };

      if (editingRecord) {
        await axiosInstance.put(`/system/tenant/${editingRecord.id}`, basePayload);
        message.success('更新租户成功');
      } else {
        const username = values.username?.trim();
        const password = values.password?.trim();
        if ((username && !password) || (!username && password)) {
          message.warning('如需同时创建管理员账号，请同时填写用户名和密码');
          setSubmitting(false);
          return;
        }
        if (username && password) {
          basePayload.username = username;
          basePayload.password = password;
        }
        await axiosInstance.post('/system/tenant', basePayload);
        message.success('创建租户成功');
      }

      setModalOpen(false);
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存租户失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/system/tenant/${id}`);
      message.success('删除租户成功');
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      message.error(err?.message || '删除租户失败');
    }
  };

  const columns: ColumnsType<TenantRecord> = [
    {
      title: '租户编号',
      dataIndex: 'id',
      width: 90,
    },
    {
      title: '租户名称',
      dataIndex: 'name',
      width: 160,
      render: (name: string, record) => (
        <Space>
          <span style={{ fontWeight: 500 }}>{name}</span>
          {record.id === 1 && <Tag color="blue">默认</Tag>}
        </Space>
      ),
    },
    {
      title: '租户套餐',
      dataIndex: ['package', 'name'],
      width: 140,
      render: (_: unknown, record) =>
        record.package?.name ? (
          <Tag color="geekblue">{record.package.name}</Tag>
        ) : (
          <Tag color="default">{record.id === 1 ? '系统内置' : '未绑定'}</Tag>
        ),
    },
    {
      title: '联系人',
      dataIndex: 'contactName',
      width: 120,
    },
    {
      title: '联系电话',
      dataIndex: 'contactMobile',
      width: 130,
      render: (val?: string | null) => val || '-',
    },
    {
      title: '账号额度',
      dataIndex: 'accountCount',
      width: 100,
      render: (val: number) => <Tag color="purple">{val}</Tag>,
    },
    {
      title: '绑定域名',
      dataIndex: 'website',
      width: 180,
      ellipsis: true,
      render: (val?: string | null) =>
        val ? (
          <Typography.Text copyable={{ text: val }} ellipsis style={{ maxWidth: 160 }}>
            {val}
          </Typography.Text>
        ) : (
          '-'
        ),
    },
    {
      title: '过期时间',
      dataIndex: 'expireTime',
      width: 170,
      render: (val: string) => {
        if (!val) return '-';
        const d = dayjs(val);
        const expired = d.isBefore(dayjs());
        return (
          <span style={{ color: expired ? '#ff4d4f' : undefined }}>
            {d.format('YYYY-MM-DD HH:mm:ss')}
            {expired && (
              <Tag color="error" style={{ marginLeft: 6 }}>
                已过期
              </Tag>
            )}
          </span>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (status: string) => (
        <Tag color={status === 'ENABLE' ? 'success' : 'error'}>
          {status === 'ENABLE' ? '启用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 140,
      render: (_: unknown, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
          >
            编辑
          </Button>
          {record.id === 1 ? (
            <Tooltip title="系统默认租户不可删除">
              <Button type="link" size="small" danger icon={<DeleteOutlined />} disabled>
                删除
              </Button>
            </Tooltip>
          ) : (
            <Popconfirm
              title="确认删除该租户？"
              description={`删除租户「${record.name}」后将无法恢复，请谨慎操作。`}
              onConfirm={() => handleDelete(record.id)}
              okText="确认删除"
              cancelText="取消"
            >
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card style={{ marginBottom: 16 }}>
        <Form form={searchForm} layout="inline" onFinish={handleSearch} style={{ rowGap: 12 }}>
          <Form.Item name="name" label="租户名称">
            <Input placeholder="请输入租户名称" allowClear style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="contactName" label="联系人">
            <Input placeholder="请输入联系人" allowClear style={{ width: 150 }} />
          </Form.Item>
          <Form.Item name="contactMobile" label="联系电话">
            <Input placeholder="请输入联系电话" allowClear style={{ width: 150 }} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              placeholder="全部状态"
              allowClear
              style={{ width: 120 }}
              options={[
                { label: '启用', value: 'ENABLE' },
                { label: '禁用', value: 'DISABLE' },
              ]}
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                查询
              </Button>
              <Button onClick={handleReset}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card
        title="租户列表"
        extra={
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => fetchList(page, pageSize, filters)}
            >
              刷新
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
              新增租户
            </Button>
          </Space>
        }
      >
        <Table<TenantRecord>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={records}
          scroll={{ x: 1400 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
        />
      </Card>

      <Modal
        forceRender
        title={editingRecord ? '编辑租户' : '新增租户'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={submitting}
        width={620}
      >
        <Form form={editForm} layout="vertical">
          <Form.Item
            name="name"
            label="租户名称"
            rules={[
              { required: true, message: '请输入租户名称' },
              { max: 50, message: '租户名称不能超过 50 个字符' },
            ]}
          >
            <Input placeholder="请输入租户名称" />
          </Form.Item>

          <Form.Item name="packageId" label="租户套餐">
            <Select
              placeholder="请选择关联租户套餐（可选）"
              allowClear
              showSearch
              optionFilterProp="label"
              options={packages.map((p) => ({ label: p.name, value: p.id }))}
            />
          </Form.Item>

          <Space style={{ width: '100%' }} size={16} align="start">
            <Form.Item
              name="contactName"
              label="联系人"
              style={{ width: 270 }}
              rules={[
                { required: true, message: '请输入联系人' },
                { max: 50, message: '联系人不能超过 50 个字符' },
              ]}
            >
              <Input placeholder="请输入联系人姓名" />
            </Form.Item>

            <Form.Item
              name="contactMobile"
              label="联系电话"
              style={{ width: 280 }}
              rules={[{ max: 20, message: '联系电话不能超过 20 个字符' }]}
            >
              <Input placeholder="请输入联系电话" />
            </Form.Item>
          </Space>

          <Space style={{ width: '100%' }} size={16} align="start">
            <Form.Item
              name="accountCount"
              label="账号额度"
              style={{ width: 270 }}
              rules={[{ required: true, message: '请输入账号额度' }]}
            >
              <InputNumber min={1} max={1000000} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item
              name="expireTime"
              label="过期时间"
              style={{ width: 280 }}
              rules={[{ required: true, message: '请选择过期时间' }]}
            >
              <DatePicker showTime style={{ width: '100%' }} placeholder="请选择过期时间" />
            </Form.Item>
          </Space>

          <Form.Item
            name="website"
            label="绑定域名"
            rules={[{ max: 256, message: '域名不能超过 256 个字符' }]}
          >
            <Input placeholder="例如：tenant.example.com（可选）" />
          </Form.Item>

          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select
              options={[
                { label: '启用', value: 'ENABLE' },
                { label: '禁用', value: 'DISABLE' },
              ]}
            />
          </Form.Item>

          {!editingRecord && (
            <>
              <Divider orientation="left" plain style={{ margin: '12px 0' }}>
                初始化租户管理员账号（可选）
              </Divider>
              <Space style={{ width: '100%' }} size={16} align="start">
                <Form.Item
                  name="username"
                  label="管理员用户名"
                  style={{ width: 270 }}
                  rules={[
                    {
                      validator: (_, val) => {
                        if (!val) return Promise.resolve();
                        if (val.trim().length < 3 || val.trim().length > 50) {
                          return Promise.reject(new Error('用户名长度需在 3-50 个字符之间'));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input placeholder="留空则暂不创建管理员" autoComplete="off" />
                </Form.Item>

                <Form.Item
                  name="password"
                  label="管理员密码"
                  style={{ width: 280 }}
                  rules={[
                    {
                      validator: (_, val) => {
                        if (!val) return Promise.resolve();
                        if (val.trim().length < 6 || val.trim().length > 50) {
                          return Promise.reject(new Error('密码长度需在 6-50 个字符之间'));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input.Password placeholder="至少 6 位字符" autoComplete="new-password" />
                </Form.Item>
              </Space>
            </>
          )}
        </Form>
      </Modal>
    </div>
  );
}
