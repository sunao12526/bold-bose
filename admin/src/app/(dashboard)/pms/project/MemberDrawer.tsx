'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Card, Drawer, Form, InputNumber, Select, Space, Table, Tag } from 'antd';
import { UserAddOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  MEMBER_ROLE_MAP,
  MEMBER_ROLE_OPTIONS,
  PmsProject,
  PmsProjectMember,
  SimpleUser,
  formatDateStr,
  formatUserLabel,
} from './types';

interface Props {
  open: boolean;
  project: PmsProject | null;
  users: SimpleUser[];
  onClose: () => void;
}

export const MemberDrawer: React.FC<Props> = ({ open, project, users, onClose }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [members, setMembers] = useState<PmsProjectMember[]>([]);

  const fetchMembers = useCallback(async () => {
    if (!project) return;
    setLoading(true);
    try {
      const res = await axiosInstance.get(`/pms/project/${project.id}/members`);
      setMembers(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载项目成员失败');
    } finally {
      setLoading(false);
    }
  }, [project, message]);

  useEffect(() => {
    if (!open || !project) return;
    form.resetFields();
    form.setFieldsValue({ role: 1 });
    fetchMembers();
  }, [open, project, form, fetchMembers]);

  const handleAddMember = async () => {
    if (!project) return;
    try {
      const v = await form.validateFields();
      setSaving(true);
      await axiosInstance.post(`/pms/project/${project.id}/members`, {
        userId: Number(v.userId),
        role: Number(v.role ?? 1),
      });
      message.success('成员配置已保存');
      form.resetFields();
      form.setFieldsValue({ role: 1 });
      fetchMembers();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存成员失败');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRole = async (member: PmsProjectMember, role: number) => {
    if (!project) return;
    try {
      await axiosInstance.post(`/pms/project/${project.id}/members`, {
        userId: member.userId,
        role,
      });
      message.success('成员角色已调整');
      fetchMembers();
    } catch (err: any) {
      message.error(err?.message || '调整角色失败');
    }
  };

  return (
    <Drawer
      title={project ? `项目成员管理 - ${project.name}` : '项目成员管理'}
      open={open}
      forceRender
      onClose={onClose}
      width={620}
    >
      <Card size="small" title="添加或调整项目成员" style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" style={{ rowGap: 12 }}>
          <Form.Item
            name="userId"
            label="成员"
            rules={[{ required: true, message: '请选择或输入用户' }]}
          >
            {users.length > 0 ? (
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="选择系统用户"
                style={{ width: 220 }}
                options={users.map((u) => ({
                  value: u.id,
                  label: u.nickname ? `${u.nickname} (${u.username})` : u.username,
                }))}
              />
            ) : (
              <InputNumber min={1} precision={0} placeholder="输入用户 ID" style={{ width: 150 }} />
            )}
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select options={MEMBER_ROLE_OPTIONS} style={{ width: 120 }} />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              loading={saving}
              onClick={handleAddMember}
            >
              添加/更新
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Table<PmsProjectMember>
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={members}
        pagination={false}
        columns={[
          {
            title: '成员',
            dataIndex: 'userId',
            render: (uid: number) => formatUserLabel(uid, users),
          },
          {
            title: '当前角色',
            dataIndex: 'role',
            width: 110,
            render: (role: number) => {
              const meta = MEMBER_ROLE_MAP[role] || { label: `角色 ${role}`, color: 'default' };
              return <Tag color={meta.color}>{meta.label}</Tag>;
            },
          },
          {
            title: '加入时间',
            dataIndex: 'createdAt',
            width: 115,
            render: (val: string) => formatDateStr(val),
          },
          {
            title: '快速调整角色',
            key: 'action',
            width: 150,
            render: (_, record) => (
              <Space>
                <Select
                  size="small"
                  value={record.role}
                  style={{ width: 110 }}
                  options={MEMBER_ROLE_OPTIONS}
                  onChange={(val) => handleQuickRole(record, val)}
                />
              </Space>
            ),
          },
        ]}
      />
    </Drawer>
  );
};
