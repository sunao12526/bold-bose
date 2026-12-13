'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { List, CreateButton, EditButton, DeleteButton } from '@refinedev/antd';
import {
  Table,
  Space,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  Button,
  Tree,
  Checkbox,
  Alert,
  message,
} from 'antd';
import type { DataNode } from 'antd/es/tree';
import { useTable, useForm } from '@refinedev/antd';
import { KeyOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { ExcelExportButton } from '@/components/excel/ExcelExportButton';

const DATA_SCOPE_OPTIONS = [
  { value: 1, label: '全部数据权限', color: 'blue' },
  { value: 2, label: '自定数据权限（指定部门）', color: 'purple' },
  { value: 3, label: '本部门数据权限', color: 'cyan' },
  { value: 4, label: '本部门及以下数据权限', color: 'geekblue' },
  { value: 5, label: '仅本人数据权限', color: 'orange' },
];

function getDataScopeMeta(scope?: number) {
  return (
    DATA_SCOPE_OPTIONS.find((item) => item.value === scope) || {
      value: 1,
      label: '全部数据权限',
      color: 'blue',
    }
  );
}

function buildDeptTree(depts: any[]): DataNode[] {
  const map: Record<number, DataNode & { children: DataNode[] }> = {};
  depts.forEach((d) => {
    map[d.id] = {
      key: d.id,
      title: d.name,
      children: [],
    };
  });

  const roots: DataNode[] = [];
  depts.forEach((d) => {
    const node = map[d.id];
    if (d.parentId && d.parentId !== 0 && map[d.parentId]) {
      map[d.parentId].children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export default function RoleList() {
  const { tableProps, tableQuery } = useTable({
    resource: 'system/role',
    syncWithLocation: true,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingRoleId, setEditingRoleId] = useState<number | undefined>(undefined);

  // 菜单权限弹窗状态
  const [isPermModalOpen, setIsPermModalOpen] = useState(false);
  const [currentRoleId, setCurrentRoleId] = useState<number | null>(null);
  const [menuTreeData, setMenuTreeData] = useState<DataNode[]>([]);
  const [checkedKeys, setCheckedKeys] = useState<React.Key[]>([]);

  // 数据权限弹窗状态
  const [isDataScopeModalOpen, setIsDataScopeModalOpen] = useState(false);
  const [dataScopeRole, setDataScopeRole] = useState<any>(null);
  const [dataScopeValue, setDataScopeValue] = useState<number>(1);
  const [deptTreeData, setDeptTreeData] = useState<DataNode[]>([]);
  const [allDeptKeys, setAllDeptKeys] = useState<React.Key[]>([]);
  const [expandedDeptKeys, setExpandedDeptKeys] = useState<React.Key[]>([]);
  const [checkedDeptKeys, setCheckedDeptKeys] = useState<React.Key[]>([]);
  const [deptCheckStrictly, setDeptCheckStrictly] = useState(true);
  const [dataScopeSaving, setDataScopeSaving] = useState(false);

  const handleCreate = () => {
    setFormMode('create');
    setEditingRoleId(undefined);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setFormMode('edit');
    setEditingRoleId(record.id);
    form.setFieldsValue(record);
    setIsModalOpen(true);
  };

  const { form, onFinish, formLoading } = useForm<any, any, any>({
    resource: 'system/role',
    action: formMode,
    id: formMode === 'edit' ? editingRoleId : undefined,
    queryOptions: {
      enabled: false,
    },
    onMutationSuccess: () => {
      setIsModalOpen(false);
      tableQuery.refetch();
    },
  });

  const handleAssignPermissions = async (role: any) => {
    setCurrentRoleId(role.id);
    try {
      const menusRes = await axiosInstance.get('/system/menu');
      const menus = Array.isArray(menusRes.data) ? menusRes.data : [];

      const map: Record<number, any> = {};
      menus.forEach((m: any) => {
        map[m.id] = { ...m, key: m.id, title: m.name, children: [] };
      });
      const tree: any[] = [];
      menus.forEach((m: any) => {
        if (m.parentId && map[m.parentId]) {
          map[m.parentId].children.push(map[m.id]);
        } else {
          tree.push(map[m.id]);
        }
      });
      setMenuTreeData(tree);

      const roleRes = await axiosInstance.get(`/system/role/${role.id}`);
      const selectedMenuIds = roleRes.data?.menus?.map((m: any) => m.menuId) || [];
      setCheckedKeys(selectedMenuIds);

      setIsPermModalOpen(true);
    } catch {
      message.error('加载权限数据失败');
    }
  };

  const handleSavePermissions = async () => {
    if (!currentRoleId) return;
    try {
      await axiosInstance.post(`/system/role/${currentRoleId}/assign-menus`, {
        menuIds: checkedKeys.map(Number),
      });
      message.success('保存菜单权限成功');
      setIsPermModalOpen(false);
    } catch {
      message.error('保存菜单权限失败');
    }
  };

  const handleOpenDataScope = async (role: any) => {
    setDataScopeRole(role);
    try {
      const [deptRes, roleRes] = await Promise.all([
        axiosInstance.get('/system/dept'),
        axiosInstance.get(`/system/role/${role.id}`),
      ]);
      const depts = Array.isArray(deptRes.data) ? deptRes.data : [];
      const deptKeys = depts.map((d: any) => d.id);
      setDeptTreeData(buildDeptTree(depts));
      setAllDeptKeys(deptKeys);
      setExpandedDeptKeys(deptKeys);

      const freshRole = roleRes.data || role;
      setDataScopeRole(freshRole);
      setDataScopeValue(Number(freshRole.dataScope || 1));
      const deptIds = Array.isArray(freshRole.dataScopeDeptIds)
        ? freshRole.dataScopeDeptIds.map(Number)
        : [];
      setCheckedDeptKeys(deptIds);
      setIsDataScopeModalOpen(true);
    } catch (err: any) {
      message.error(err?.message || '加载部门与数据权限信息失败');
    }
  };

  const handleSaveDataScope = async () => {
    if (!dataScopeRole) return;
    if (dataScopeValue === 2 && checkedDeptKeys.length === 0) {
      message.warning('选择“自定数据权限”时请至少勾选一个部门');
      return;
    }

    setDataScopeSaving(true);
    try {
      await axiosInstance.put(`/system/role/${dataScopeRole.id}/data-scope`, {
        dataScope: dataScopeValue,
        dataScopeDeptIds: dataScopeValue === 2 ? checkedDeptKeys.map(Number) : [],
      });
      message.success('保存数据权限成功');
      setIsDataScopeModalOpen(false);
      tableQuery.refetch();
    } catch (err: any) {
      message.error(err?.message || '保存数据权限失败');
    } finally {
      setDataScopeSaving(false);
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <List
        headerProps={{
          extra: (
            <Space>
              <ExcelExportButton
                resource="system/role"
                filename="角色列表"
                columns={[
                  { title: '角色ID', dataIndex: 'id' },
                  { title: '角色名称', dataIndex: 'name' },
                  { title: '权限字符', dataIndex: 'code' },
                  { title: '显示顺序', dataIndex: 'sort' },
                  {
                    title: '数据范围',
                    dataIndex: 'dataScope',
                    render: (val) => getDataScopeMeta(val).label,
                  },
                  {
                    title: '状态',
                    dataIndex: 'status',
                    render: (status) => (status === 'ENABLE' ? '启用' : '禁用'),
                  },
                  {
                    title: '创建时间',
                    dataIndex: 'createdAt',
                    render: (val) => (val ? new Date(val).toLocaleString() : '-'),
                  },
                ]}
              />
              <CreateButton onClick={handleCreate} />
            </Space>
          ),
        }}
      >
        <Table {...tableProps} rowKey="id">
          <Table.Column dataIndex="id" title="ID" width={80} />
          <Table.Column dataIndex="name" title="角色名称" />
          <Table.Column dataIndex="code" title="权限字符" />
          <Table.Column dataIndex="sort" title="显示顺序" width={100} />
          <Table.Column
            dataIndex="dataScope"
            title="数据权限"
            width={190}
            render={(scope: number) => {
              const meta = getDataScopeMeta(scope);
              return <Tag color={meta.color}>{meta.label}</Tag>;
            }}
          />
          <Table.Column
            dataIndex="status"
            title="状态"
            width={90}
            render={(status: string) => (
              <Tag color={status === 'ENABLE' ? 'green' : 'red'}>
                {status === 'ENABLE' ? '启用' : '禁用'}
              </Tag>
            )}
          />
          <Table.Column
            title="操作"
            dataIndex="actions"
            width={260}
            render={(_, record: any) => (
              <Space>
                <Button
                  icon={<KeyOutlined />}
                  size="small"
                  onClick={() => handleAssignPermissions(record)}
                  title="分配菜单权限"
                >
                  菜单权限
                </Button>
                <Button
                  icon={<SafetyCertificateOutlined />}
                  size="small"
                  onClick={() => handleOpenDataScope(record)}
                  title="分配数据权限"
                >
                  数据权限
                </Button>
                <EditButton hideText size="small" onClick={() => handleEdit(record)} />
                <DeleteButton
                  hideText
                  size="small"
                  recordItemId={record.id}
                  onSuccess={() => tableQuery.refetch()}
                />
              </Space>
            )}
          />
        </Table>
      </List>

      {/* 新增 / 编辑角色弹窗 */}
      <Modal
        forceRender
        title={formMode === 'create' ? '新增角色' : '编辑角色'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={formLoading}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => {
            const payload = {
              name: values.name,
              code: values.code,
              sort: Number(values.sort ?? 0),
              status: values.status || 'ENABLE',
              remark: values.remark ?? null,
            };
            onFinish(payload);
          }}
        >
          {formMode === 'edit' && (
            <Form.Item name="id" hidden>
              <Input />
            </Form.Item>
          )}

          <Form.Item
            name="name"
            label="角色名称"
            rules={[{ required: true, message: '请输入角色名称' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            name="code"
            label="权限字符"
            rules={[{ required: true, message: '请输入权限字符' }]}
          >
            <Input disabled={formMode === 'edit'} />
          </Form.Item>

          <Form.Item name="sort" label="显示顺序" initialValue={0}>
            <Input type="number" />
          </Form.Item>

          <Form.Item name="status" label="状态" initialValue="ENABLE">
            <Select>
              <Select.Option value="ENABLE">启用</Select.Option>
              <Select.Option value="DISABLE">禁用</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="remark" label="备注">
            <Input.TextArea />
          </Form.Item>
        </Form>
      </Modal>

      {/* 分配菜单权限弹窗 */}
      <Modal
        title="分配菜单权限"
        open={isPermModalOpen}
        onCancel={() => setIsPermModalOpen(false)}
        onOk={handleSavePermissions}
      >
        <div style={{ maxHeight: 420, overflowY: 'auto' }}>
          <Tree
            checkable
            checkStrictly
            defaultExpandAll
            treeData={menuTreeData}
            checkedKeys={checkedKeys}
            onCheck={(checked) => {
              const keys = Array.isArray(checked) ? checked : checked.checked;
              setCheckedKeys(keys);
            }}
          />
        </div>
      </Modal>

      {/* 分配数据权限弹窗 */}
      <Modal
        title="分配数据权限"
        open={isDataScopeModalOpen}
        onCancel={() => setIsDataScopeModalOpen(false)}
        onOk={handleSaveDataScope}
        confirmLoading={dataScopeSaving}
        width={560}
      >
        <Form layout="vertical">
          <Form.Item label="角色名称">
            <Input value={dataScopeRole?.name || ''} disabled />
          </Form.Item>

          <Form.Item label="权限字符">
            <Input value={dataScopeRole?.code || ''} disabled />
          </Form.Item>

          <Form.Item label="数据范围" required>
            <Select
              value={dataScopeValue}
              onChange={(val) => setDataScopeValue(val)}
              options={DATA_SCOPE_OPTIONS.map((opt) => ({
                label: opt.label,
                value: opt.value,
              }))}
            />
          </Form.Item>

          {dataScopeValue === 2 && (
            <Form.Item label={`自定义部门权限（已选 ${checkedDeptKeys.length} 个部门）`}>
              <div style={{ marginBottom: 8 }}>
                <Space wrap>
                  <Checkbox
                    checked={
                      allDeptKeys.length > 0 && checkedDeptKeys.length === allDeptKeys.length
                    }
                    indeterminate={
                      checkedDeptKeys.length > 0 && checkedDeptKeys.length < allDeptKeys.length
                    }
                    onChange={(e) => setCheckedDeptKeys(e.target.checked ? allDeptKeys : [])}
                  >
                    全选/全不选
                  </Checkbox>
                  <Checkbox
                    checked={
                      allDeptKeys.length > 0 && expandedDeptKeys.length === allDeptKeys.length
                    }
                    onChange={(e) => setExpandedDeptKeys(e.target.checked ? allDeptKeys : [])}
                  >
                    展开/折叠
                  </Checkbox>
                  <Checkbox
                    checked={!deptCheckStrictly}
                    onChange={(e) => setDeptCheckStrictly(!e.target.checked)}
                  >
                    父子联动
                  </Checkbox>
                </Space>
              </div>
              {deptTreeData.length === 0 ? (
                <Alert type="info" showIcon message="当前暂无部门数据，请先在部门管理中创建部门。" />
              ) : (
                <div
                  style={{
                    border: '1px solid #d9d9d9',
                    borderRadius: 6,
                    padding: '8px 12px',
                    maxHeight: 260,
                    overflowY: 'auto',
                  }}
                >
                  <Tree
                    checkable
                    checkStrictly={deptCheckStrictly}
                    expandedKeys={expandedDeptKeys}
                    onExpand={(keys) => setExpandedDeptKeys(keys)}
                    treeData={deptTreeData}
                    checkedKeys={checkedDeptKeys}
                    onCheck={(checked) => {
                      const keys = Array.isArray(checked) ? checked : checked.checked;
                      setCheckedDeptKeys(keys);
                    }}
                  />
                </div>
              )}
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}
