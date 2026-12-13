'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import {
  AutoComplete,
  Avatar,
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  DisconnectOutlined,
  EditOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface SocialClientRecord {
  id: number;
  type: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  status: 'ENABLE' | 'DISABLE';
  createdAt: string;
  updatedAt: string;
}

interface SocialUserRecord {
  id: number;
  userId: number;
  type: string;
  openid: string;
  nickname?: string | null;
  avatar?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: number;
    username: string;
    nickname?: string | null;
  } | null;
}

const SOCIAL_PLATFORMS = [
  { value: 'WECHAT', label: '微信开放平台 (WECHAT)', color: 'green' },
  { value: 'WECHAT_MP', label: '微信公众号 (WECHAT_MP)', color: 'lime' },
  { value: 'WECHAT_MINI_APP', label: '微信小程序 (WECHAT_MINI_APP)', color: 'cyan' },
  { value: 'DINGTALK', label: '钉钉 (DINGTALK)', color: 'blue' },
  { value: 'GITHUB', label: 'GitHub (GITHUB)', color: 'default' },
  { value: 'QQ', label: 'QQ 互联 (QQ)', color: 'geekblue' },
  { value: 'FEISHU', label: '飞书 (FEISHU)', color: 'purple' },
  { value: 'ALIPAY', label: '支付宝 (ALIPAY)', color: 'processing' },
];

function renderPlatformTag(type: string) {
  const preset = SOCIAL_PLATFORMS.find((p) => p.value === type?.toUpperCase());
  return <Tag color={preset?.color || 'blue'}>{preset ? preset.label : type}</Tag>;
}

export default function SocialManagePage() {
  // ================= Tab 1: 社交应用配置 =================
  const [clientSearchForm] = Form.useForm();
  const [clientEditForm] = Form.useForm();
  const [clientLoading, setClientLoading] = useState(false);
  const [clientSubmitting, setClientSubmitting] = useState(false);
  const [clients, setClients] = useState<SocialClientRecord[]>([]);
  const [clientTotal, setClientTotal] = useState(0);
  const [clientPage, setClientPage] = useState(1);
  const [clientPageSize, setClientPageSize] = useState(20);
  const [clientFilters, setClientFilters] = useState<{ type?: string; status?: string }>({});
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<SocialClientRecord | null>(null);
  const [visibleSecrets, setVisibleSecrets] = useState<Record<number, boolean>>({});

  // ================= Tab 2: 社交绑定用户 =================
  const [userSearchForm] = Form.useForm();
  const [userLoading, setUserLoading] = useState(false);
  const [users, setUsers] = useState<SocialUserRecord[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userPageSize, setUserPageSize] = useState(20);
  const [userFilters, setUserFilters] = useState<{
    type?: string;
    nickname?: string;
    openid?: string;
    userId?: number;
  }>({});
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SocialUserRecord | null>(null);

  const fetchClients = useCallback(
    async (nextPage = clientPage, nextPageSize = clientPageSize, nextFilters = clientFilters) => {
      setClientLoading(true);
      try {
        const params: Record<string, unknown> = {
          page: nextPage,
          pageSize: nextPageSize,
        };
        if (nextFilters.type?.trim()) params.type = nextFilters.type.trim();
        if (nextFilters.status) params.status = nextFilters.status;

        const res = await axiosInstance.get<{
          items: SocialClientRecord[];
          total: number;
        }>('/system/social-client', { params });
        setClients(res.data?.items || []);
        setClientTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载社交应用配置失败');
      } finally {
        setClientLoading(false);
      }
    },
    [clientPage, clientPageSize, clientFilters],
  );

  const fetchUsers = useCallback(
    async (nextPage = userPage, nextPageSize = userPageSize, nextFilters = userFilters) => {
      setUserLoading(true);
      try {
        const params: Record<string, unknown> = {
          page: nextPage,
          pageSize: nextPageSize,
        };
        if (nextFilters.type?.trim()) params.type = nextFilters.type.trim();
        if (nextFilters.nickname?.trim()) params.nickname = nextFilters.nickname.trim();
        if (nextFilters.openid?.trim()) params.openid = nextFilters.openid.trim();
        if (nextFilters.userId !== undefined && nextFilters.userId !== null) {
          params.userId = nextFilters.userId;
        }

        const res = await axiosInstance.get<{
          items: SocialUserRecord[];
          total: number;
        }>('/system/social-user', { params });
        setUsers(res.data?.items || []);
        setUserTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载社交绑定用户失败');
      } finally {
        setUserLoading(false);
      }
    },
    [userPage, userPageSize, userFilters],
  );

  useEffect(() => {
    fetchClients(clientPage, clientPageSize, clientFilters);
  }, [fetchClients, clientPage, clientPageSize, clientFilters]);

  useEffect(() => {
    fetchUsers(userPage, userPageSize, userFilters);
  }, [fetchUsers, userPage, userPageSize, userFilters]);

  // SocialClient actions
  const openCreateClient = () => {
    setEditingClient(null);
    clientEditForm.resetFields();
    clientEditForm.setFieldsValue({ status: 'ENABLE' });
    setClientModalOpen(true);
  };

  const openEditClient = (record: SocialClientRecord) => {
    setEditingClient(record);
    clientEditForm.resetFields();
    clientEditForm.setFieldsValue({
      type: record.type,
      clientId: record.clientId,
      clientSecret: record.clientSecret,
      redirectUri: record.redirectUri,
      status: record.status,
    });
    setClientModalOpen(true);
  };

  const handleSaveClient = async () => {
    try {
      const values = await clientEditForm.validateFields();
      setClientSubmitting(true);
      const payload = {
        type: values.type.trim().toUpperCase(),
        clientId: values.clientId.trim(),
        clientSecret: values.clientSecret.trim(),
        redirectUri: values.redirectUri.trim(),
        status: values.status || 'ENABLE',
      };

      if (editingClient) {
        await axiosInstance.put(`/system/social-client/${editingClient.id}`, payload);
        message.success('修改社交应用配置成功');
      } else {
        await axiosInstance.post('/system/social-client', payload);
        message.success('创建社交应用配置成功');
      }

      setClientModalOpen(false);
      fetchClients(clientPage, clientPageSize, clientFilters);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存社交应用配置失败');
    } finally {
      setClientSubmitting(false);
    }
  };

  const handleDeleteClient = async (id: number) => {
    try {
      await axiosInstance.delete(`/system/social-client/${id}`);
      message.success('删除社交应用配置成功');
      fetchClients(clientPage, clientPageSize, clientFilters);
    } catch (err: any) {
      message.error(err?.message || '删除社交应用配置失败');
    }
  };

  // SocialUser actions
  const openUserDetail = async (record: SocialUserRecord) => {
    setSelectedUser(record);
    setDetailDrawerOpen(true);
    setDetailLoading(true);
    try {
      const res = await axiosInstance.get<SocialUserRecord>(`/system/social-user/${record.id}`);
      if (res.data) {
        setSelectedUser(res.data);
      }
    } catch (err: any) {
      message.error(err?.message || '获取社交绑定详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUnbindUser = async (id: number) => {
    try {
      await axiosInstance.delete(`/system/social-user/${id}`);
      message.success('解绑社交账号成功');
      fetchUsers(userPage, userPageSize, userFilters);
    } catch (err: any) {
      message.error(err?.message || '解绑失败');
    }
  };

  const clientColumns: ColumnsType<SocialClientRecord> = [
    { title: '编号', dataIndex: 'id', width: 80 },
    {
      title: '社交平台',
      dataIndex: 'type',
      width: 210,
      render: (type: string) => renderPlatformTag(type),
    },
    {
      title: 'Client ID',
      dataIndex: 'clientId',
      width: 200,
      render: (val: string) => (
        <Typography.Text copyable code>
          {val}
        </Typography.Text>
      ),
    },
    {
      title: 'Client Secret',
      dataIndex: 'clientSecret',
      width: 220,
      render: (val: string, record) => {
        const visible = !!visibleSecrets[record.id];
        return (
          <Space size={4}>
            <Typography.Text code>
              {visible ? val : '••••••••••••'}
            </Typography.Text>
            <Button
              type="text"
              size="small"
              icon={visible ? <EyeInvisibleOutlined /> : <EyeOutlined />}
              onClick={() =>
                setVisibleSecrets((prev) => ({ ...prev, [record.id]: !prev[record.id] }))
              }
            />
          </Space>
        );
      },
    },
    {
      title: '回调地址 (Redirect URI)',
      dataIndex: 'redirectUri',
      ellipsis: true,
      render: (val: string) => (
        <Typography.Text copyable={{ text: val }} ellipsis style={{ maxWidth: 260 }}>
          {val}
        </Typography.Text>
      ),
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
      title: '更新时间',
      dataIndex: 'updatedAt',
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
            onClick={() => openEditClient(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除该社交应用配置？"
            onConfirm={() => handleDeleteClient(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const userColumns: ColumnsType<SocialUserRecord> = [
    { title: '绑定编号', dataIndex: 'id', width: 90 },
    {
      title: '社交平台',
      dataIndex: 'type',
      width: 190,
      render: (type: string) => renderPlatformTag(type),
    },
    {
      title: '社交账号',
      key: 'profile',
      width: 200,
      render: (_: unknown, record) => (
        <Space>
          <Avatar src={record.avatar || undefined} icon={<UserOutlined />} size="small" />
          <span>{record.nickname || '未设置昵称'}</span>
        </Space>
      ),
    },
    {
      title: 'OpenID',
      dataIndex: 'openid',
      width: 220,
      ellipsis: true,
      render: (val: string) => (
        <Typography.Text copyable code>
          {val}
        </Typography.Text>
      ),
    },
    {
      title: '关联系统用户',
      key: 'systemUser',
      width: 200,
      render: (_: unknown, record) =>
        record.user ? (
          <Space size={4}>
            <Tag color="blue">ID: {record.user.id}</Tag>
            <span>{record.user.nickname || record.user.username}</span>
          </Space>
        ) : (
          <Tag>用户 ID: {record.userId}</Tag>
        ),
    },
    {
      title: '绑定时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 150,
      render: (_: unknown, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => openUserDetail(record)}
          >
            详情
          </Button>
          <Popconfirm
            title="确认解绑该社交用户？"
            description="解绑后该用户将无法使用此三方账号快捷登录。"
            onConfirm={() => handleUnbindUser(record.id)}
            okText="确认解绑"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DisconnectOutlined />}>
              解绑
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card>
        <Tabs
          defaultActiveKey="clients"
          items={[
            {
              key: 'clients',
              label: '社交应用配置',
              children: (
                <>
                  <Form
                    form={clientSearchForm}
                    layout="inline"
                    onFinish={(vals) => {
                      setClientPage(1);
                      setClientFilters(vals);
                    }}
                    style={{ marginBottom: 16, rowGap: 12 }}
                  >
                    <Form.Item name="type" label="平台类型">
                      <Input placeholder="如 WECHAT / GITHUB" allowClear style={{ width: 180 }} />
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
                        <Button
                          onClick={() => {
                            clientSearchForm.resetFields();
                            setClientPage(1);
                            setClientFilters({});
                          }}
                        >
                          重置
                        </Button>
                        <Button
                          icon={<ReloadOutlined />}
                          onClick={() => fetchClients(clientPage, clientPageSize, clientFilters)}
                        >
                          刷新
                        </Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateClient}>
                          新增配置
                        </Button>
                      </Space>
                    </Form.Item>
                  </Form>

                  <Table<SocialClientRecord>
                    rowKey="id"
                    loading={clientLoading}
                    columns={clientColumns}
                    dataSource={clients}
                    scroll={{ x: 1200 }}
                    pagination={{
                      current: clientPage,
                      pageSize: clientPageSize,
                      total: clientTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 条`,
                      onChange: (p, ps) => {
                        setClientPage(p);
                        setClientPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
            {
              key: 'users',
              label: '社交绑定用户',
              children: (
                <>
                  <Form
                    form={userSearchForm}
                    layout="inline"
                    onFinish={(vals) => {
                      setUserPage(1);
                      setUserFilters(vals);
                    }}
                    style={{ marginBottom: 16, rowGap: 12 }}
                  >
                    <Form.Item name="type" label="平台类型">
                      <Input placeholder="如 WECHAT / DINGTALK" allowClear style={{ width: 160 }} />
                    </Form.Item>
                    <Form.Item name="nickname" label="社交昵称">
                      <Input placeholder="请输入社交昵称" allowClear style={{ width: 160 }} />
                    </Form.Item>
                    <Form.Item name="openid" label="OpenID">
                      <Input placeholder="请输入 OpenID" allowClear style={{ width: 180 }} />
                    </Form.Item>
                    <Form.Item name="userId" label="系统用户 ID">
                      <InputNumber placeholder="用户 ID" min={1} style={{ width: 120 }} />
                    </Form.Item>
                    <Form.Item>
                      <Space>
                        <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                          查询
                        </Button>
                        <Button
                          onClick={() => {
                            userSearchForm.resetFields();
                            setUserPage(1);
                            setUserFilters({});
                          }}
                        >
                          重置
                        </Button>
                        <Button
                          icon={<ReloadOutlined />}
                          onClick={() => fetchUsers(userPage, userPageSize, userFilters)}
                        >
                          刷新
                        </Button>
                      </Space>
                    </Form.Item>
                  </Form>

                  <Table<SocialUserRecord>
                    rowKey="id"
                    loading={userLoading}
                    columns={userColumns}
                    dataSource={users}
                    scroll={{ x: 1100 }}
                    pagination={{
                      current: userPage,
                      pageSize: userPageSize,
                      total: userTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 条`,
                      onChange: (p, ps) => {
                        setUserPage(p);
                        setUserPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        forceRender
        title={editingClient ? '编辑社交应用配置' : '新增社交应用配置'}
        open={clientModalOpen}
        onCancel={() => setClientModalOpen(false)}
        onOk={handleSaveClient}
        confirmLoading={clientSubmitting}
        width={560}
      >
        <Form form={clientEditForm} layout="vertical">
          <Form.Item
            name="type"
            label="社交平台类型"
            tooltip="系统将自动转换为大写并保证平台类型唯一"
            rules={[
              { required: true, message: '请选择或输入平台类型' },
              { max: 50, message: '平台类型不能超过 50 个字符' },
            ]}
          >
            <AutoComplete
              placeholder="请选择或输入平台标识（如 WECHAT、GITHUB、DINGTALK）"
              options={SOCIAL_PLATFORMS.map((p) => ({ value: p.value, label: p.label }))}
              filterOption={(input, option) =>
                (option?.value ?? '').toUpperCase().includes(input.toUpperCase()) ||
                (option?.label ?? '').toUpperCase().includes(input.toUpperCase())
              }
            />
          </Form.Item>

          <Form.Item
            name="clientId"
            label="Client ID / AppID"
            rules={[
              { required: true, message: '请输入 Client ID' },
              { max: 100, message: 'Client ID 不能超过 100 个字符' },
            ]}
          >
            <Input placeholder="请输入第三方平台分配的 Client ID / AppID" />
          </Form.Item>

          <Form.Item
            name="clientSecret"
            label="Client Secret / AppSecret"
            rules={[
              { required: true, message: '请输入 Client Secret' },
              { max: 100, message: 'Client Secret 不能超过 100 个字符' },
            ]}
          >
            <Input.Password placeholder="请输入第三方平台分配的密钥" />
          </Form.Item>

          <Form.Item
            name="redirectUri"
            label="授权回调地址 (Redirect URI)"
            rules={[
              { required: true, message: '请输入授权回调地址' },
              { max: 200, message: '回调地址不能超过 200 个字符' },
            ]}
          >
            <Input placeholder="例如：https://admin.example.com/social-callback" />
          </Form.Item>

          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select
              options={[
                { label: '启用', value: 'ENABLE' },
                { label: '禁用', value: 'DISABLE' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="社交用户绑定详情"
        width={520}
        open={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
        loading={detailLoading}
      >
        {selectedUser && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="绑定编号">{selectedUser.id}</Descriptions.Item>
            <Descriptions.Item label="社交平台">
              {renderPlatformTag(selectedUser.type)}
            </Descriptions.Item>
            <Descriptions.Item label="社交头像">
              <Avatar src={selectedUser.avatar || undefined} icon={<UserOutlined />} size={48} />
            </Descriptions.Item>
            <Descriptions.Item label="社交昵称">
              {selectedUser.nickname || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="OpenID">
              <Typography.Text copyable code>
                {selectedUser.openid}
              </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="关联系统用户 ID">
              {selectedUser.userId}
            </Descriptions.Item>
            <Descriptions.Item label="系统用户名">
              {selectedUser.user?.username || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="系统用户昵称">
              {selectedUser.user?.nickname || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="绑定时间">
              {dayjs(selectedUser.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            <Descriptions.Item label="更新时间">
              {dayjs(selectedUser.updatedAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
