'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Tree,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { DataNode } from 'antd/es/tree';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface TenantPackageRecord {
  id: number;
  name: string;
  status: 'ENABLE' | 'DISABLE';
  remark?: string | null;
  menuIds: number[];
  createdAt: string;
  updatedAt: string;
}

interface MenuItem {
  id: number;
  name: string;
  parentId?: number | null;
  type?: string;
}

interface PackageSearchValues {
  name?: string;
  status?: 'ENABLE' | 'DISABLE';
}

function buildMenuTree(menus: MenuItem[]): DataNode[] {
  const map: Record<number, DataNode & { children: DataNode[] }> = {};
  menus.forEach((m) => {
    map[m.id] = {
      key: m.id,
      title: m.name,
      children: [],
    };
  });

  const roots: DataNode[] = [];
  menus.forEach((m) => {
    const node = map[m.id];
    if (m.parentId && map[m.parentId]) {
      map[m.parentId].children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export default function TenantPackagePage() {
  const [searchForm] = Form.useForm<PackageSearchValues>();
  const [editForm] = Form.useForm();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [records, setRecords] = useState<TenantPackageRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<PackageSearchValues>({});

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TenantPackageRecord | null>(null);
  const [checkedMenuIds, setCheckedMenuIds] = useState<React.Key[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [checkStrictly, setCheckStrictly] = useState(true);

  const menuTreeData = useMemo(() => buildMenuTree(menus), [menus]);
  const allMenuKeys = useMemo(() => menus.map((m) => m.id), [menus]);

  const loadMenus = useCallback(async () => {
    try {
      const res = await axiosInstance.get<MenuItem[]>('/system/menu');
      const list = Array.isArray(res.data) ? res.data : [];
      setMenus(list);
      setExpandedKeys(list.map((m) => m.id));
    } catch {
      message.error('加载菜单树失败');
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
        if (nextFilters.status) params.status = nextFilters.status;

        const res = await axiosInstance.get<{
          items: TenantPackageRecord[];
          total: number;
        }>('/system/tenant-package', { params });
        setRecords(res.data?.items || []);
        setTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载租户套餐失败');
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, filters],
  );

  useEffect(() => {
    loadMenus();
  }, [loadMenus]);

  useEffect(() => {
    fetchList(page, pageSize, filters);
  }, [fetchList, page, pageSize, filters]);

  const handleSearch = (values: PackageSearchValues) => {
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
    editForm.setFieldsValue({ status: 'ENABLE', remark: '' });
    setCheckedMenuIds([]);
    if (menus.length === 0) {
      loadMenus();
    }
    setModalOpen(true);
  };

  const openEditModal = (record: TenantPackageRecord) => {
    setEditingRecord(record);
    editForm.resetFields();
    editForm.setFieldsValue({
      name: record.name,
      status: record.status,
      remark: record.remark || '',
    });
    const ids = Array.isArray(record.menuIds) ? record.menuIds.map(Number) : [];
    setCheckedMenuIds(ids);
    if (menus.length === 0) {
      loadMenus();
    }
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await editForm.validateFields();
      setSubmitting(true);

      const payload = {
        name: values.name.trim(),
        status: values.status || 'ENABLE',
        remark: values.remark?.trim() || null,
        menuIds: checkedMenuIds.map(Number),
      };

      if (editingRecord) {
        await axiosInstance.put(`/system/tenant-package/${editingRecord.id}`, payload);
        message.success('更新租户套餐成功');
      } else {
        await axiosInstance.post('/system/tenant-package', payload);
        message.success('创建租户套餐成功');
      }

      setModalOpen(false);
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存租户套餐失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/system/tenant-package/${id}`);
      message.success('删除租户套餐成功');
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      message.error(err?.message || '删除租户套餐失败');
    }
  };

  const columns: ColumnsType<TenantPackageRecord> = [
    {
      title: '套餐编号',
      dataIndex: 'id',
      width: 90,
    },
    {
      title: '套餐名称',
      dataIndex: 'name',
      width: 200,
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: '已选菜单权限',
      dataIndex: 'menuIds',
      width: 150,
      render: (menuIds: number[]) => {
        const count = Array.isArray(menuIds) ? menuIds.length : 0;
        return <Tag color={count > 0 ? 'blue' : 'default'}>{count} 项菜单</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={status === 'ENABLE' ? 'success' : 'error'}>
          {status === 'ENABLE' ? '启用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '备注',
      dataIndex: 'remark',
      ellipsis: true,
      render: (val?: string | null) => val || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 180,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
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
          <Popconfirm
            title="确认删除该租户套餐？"
            description="若已有租户关联该套餐，系统将禁止删除。"
            onConfirm={() => handleDelete(record.id)}
            okText="确认删除"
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

  return (
    <div style={{ padding: '24px' }}>
      <Card style={{ marginBottom: 16 }}>
        <Form form={searchForm} layout="inline" onFinish={handleSearch} style={{ rowGap: 12 }}>
          <Form.Item name="name" label="套餐名称">
            <Input placeholder="请输入套餐名称" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              placeholder="全部状态"
              allowClear
              style={{ width: 130 }}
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
        title="租户套餐列表"
        extra={
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => fetchList(page, pageSize, filters)}
            >
              刷新
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
              新增套餐
            </Button>
          </Space>
        }
      >
        <Table<TenantPackageRecord>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={records}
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
        title={editingRecord ? '编辑租户套餐' : '新增租户套餐'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={submitting}
        width={600}
      >
        <Form form={editForm} layout="vertical">
          <Form.Item
            name="name"
            label="套餐名称"
            rules={[
              { required: true, message: '请输入套餐名称' },
              { max: 50, message: '套餐名称不能超过 50 个字符' },
            ]}
          >
            <Input placeholder="请输入套餐名称" />
          </Form.Item>

          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select
              options={[
                { label: '启用', value: 'ENABLE' },
                { label: '禁用', value: 'DISABLE' },
              ]}
            />
          </Form.Item>

          <Form.Item label={`菜单权限（已选 ${checkedMenuIds.length} 项）`}>
            <div style={{ marginBottom: 8 }}>
              <Space wrap>
                <Checkbox
                  checked={allMenuKeys.length > 0 && checkedMenuIds.length === allMenuKeys.length}
                  indeterminate={
                    checkedMenuIds.length > 0 && checkedMenuIds.length < allMenuKeys.length
                  }
                  onChange={(e) => setCheckedMenuIds(e.target.checked ? allMenuKeys : [])}
                >
                  全选/全不选
                </Checkbox>
                <Checkbox
                  checked={expandedKeys.length === allMenuKeys.length && allMenuKeys.length > 0}
                  onChange={(e) => setExpandedKeys(e.target.checked ? allMenuKeys : [])}
                >
                  展开/折叠
                </Checkbox>
                <Checkbox
                  checked={!checkStrictly}
                  onChange={(e) => setCheckStrictly(!e.target.checked)}
                >
                  父子联动
                </Checkbox>
              </Space>
            </div>
            <div
              style={{
                border: '1px solid #d9d9d9',
                borderRadius: 6,
                padding: '8px 12px',
                maxHeight: 280,
                overflowY: 'auto',
              }}
            >
              <Tree
                checkable
                checkStrictly={checkStrictly}
                expandedKeys={expandedKeys}
                onExpand={(keys) => setExpandedKeys(keys)}
                treeData={menuTreeData}
                checkedKeys={checkedMenuIds}
                onCheck={(checked) => {
                  const nextKeys = Array.isArray(checked) ? checked : checked.checked;
                  setCheckedMenuIds(nextKeys);
                }}
              />
            </div>
          </Form.Item>

          <Form.Item
            name="remark"
            label="备注"
            rules={[{ max: 500, message: '备注不能超过 500 个字符' }]}
          >
            <Input.TextArea rows={3} placeholder="请输入套餐说明或备注" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
