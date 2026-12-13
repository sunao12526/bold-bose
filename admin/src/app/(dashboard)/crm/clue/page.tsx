'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, MessageOutlined, PlusOutlined, SwapOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import { FollowUpDrawer } from '../customer/FollowUpDrawer';
import { BIZ_TYPE, LEVEL_OPTIONS, SOURCE_OPTIONS, cleanPayload, fmtTime, levelLabel, sourceLabel, useCrmTable } from '../customer/shared';
import { DatePicker } from 'antd';

export default function CrmCluePage() {
  const { items, loading, reload, search, pagination } = useCrmTable('/crm/clue/page');
  const [filterForm] = Form.useForm();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [followClue, setFollowClue] = useState<any>(null);

  const handleSearch = (v: any) =>
    search({ name: v.name, mobile: v.mobile, ...(v.transformStatus === 'true' ? { transformStatus: true } : {}) });

  const openModal = (record?: any) => {
    setEditing(record || null);
    form.resetFields();
    if (record) {
      form.setFieldsValue({
        ...record,
        contactNextTime: record.contactNextTime ? dayjs(record.contactNextTime) : null,
      });
    }
    setOpen(true);
  };

  const handleSubmit = async (values: any) => {
    const payload: any = cleanPayload({
      ...values,
      contactNextTime: values.contactNextTime ? values.contactNextTime.toISOString() : null,
    });
    // ownerUserId 后端使用 coerce.number()，null 会被转成 0，故未填写时不提交
    if (payload.ownerUserId == null) delete payload.ownerUserId;
    setSaving(true);
    try {
      if (editing) await axiosInstance.put(`/crm/clue/${editing.id}`, payload);
      else await axiosInstance.post('/crm/clue', payload);
      message.success(editing ? '线索已更新' : '线索已创建');
      setOpen(false);
      reload();
    } catch (err: any) {
      message.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleTransform = async (id: number) => {
    try {
      await axiosInstance.put(`/crm/clue/${id}/transform`);
      message.success('线索已转化为客户');
      reload();
    } catch (err: any) {
      message.error(err?.message || '转化失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/crm/clue/${id}`);
      message.success('已删除');
      reload();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const columns: ColumnsType<any> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: '线索名称', dataIndex: 'name', width: 180, ellipsis: true, render: (v: string) => <b>{v}</b> },
    { title: '手机', dataIndex: 'mobile', width: 130, render: (v: string) => v || '-' },
    { title: '电话', dataIndex: 'telephone', width: 120, render: (v: string) => v || '-' },
    { title: '邮箱', dataIndex: 'email', width: 170, ellipsis: true, render: (v: string) => v || '-' },
    {
      title: '级别', dataIndex: 'level', width: 110,
      render: (v: number) => { const l = levelLabel(v); return l ? <Tag color={l.color}>{l.label.slice(0, 1)} 级</Tag> : '-'; },
    },
    { title: '来源', dataIndex: 'source', width: 100, render: (v: number) => sourceLabel(v) || '-' },
    { title: '负责人', dataIndex: 'ownerUserId', width: 90, render: (v: number) => (v ? `用户 #${v}` : '-') },
    {
      title: '跟进状态', dataIndex: 'followUpStatus', width: 90,
      render: (v: boolean) => <Tag color={v ? 'green' : 'default'}>{v ? '已跟进' : '未跟进'}</Tag>,
    },
    { title: '最后联系', dataIndex: 'contactLastTime', width: 150, render: fmtTime },
    { title: '下次联系', dataIndex: 'contactNextTime', width: 150, render: fmtTime },
    {
      title: '转化状态', dataIndex: 'transformStatus', width: 100,
      render: (v: boolean, r: any) => (v ? <Tag color="success">已转客户{r.customerId ? ` #${r.customerId}` : ''}</Tag> : <Tag>未转化</Tag>),
    },
    {
      title: '操作', key: 'actions', width: 290, fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<MessageOutlined />} onClick={() => setFollowClue(r)}>跟进</Button>
          <Popconfirm title="确认将该线索转化为客户？" description="转化后将自动创建客户并复制线索资料" disabled={r.transformStatus} onConfirm={() => handleTransform(r.id)}>
            <Button type="link" size="small" icon={<SwapOutlined />} disabled={r.transformStatus}>转客户</Button>
          </Popconfirm>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openModal(r)}>编辑</Button>
          <Popconfirm title="确认删除该线索？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card title="线索管理" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增线索</Button>}>
        <Form form={filterForm} layout="inline" onFinish={handleSearch} style={{ marginBottom: 16, rowGap: 8 }}>
          <Form.Item name="name" label="线索名称"><Input allowClear placeholder="请输入名称" /></Form.Item>
          <Form.Item name="mobile" label="手机号"><Input allowClear placeholder="请输入手机号" /></Form.Item>
          <Form.Item name="transformStatus" label="转化状态">
            <Select allowClear style={{ width: 130 }} placeholder="全部" options={[{ value: 'true', label: '已转化' }]} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={() => { filterForm.resetFields(); search({}); }}>重置</Button>
          </Space>
        </Form>
        <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={items} pagination={pagination} scroll={{ x: 1700 }} />
      </Card>

      <Modal forceRender title={editing ? '编辑线索' : '新增线索'} open={open} width={680} confirmLoading={saving}
        onCancel={() => setOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="name" label="线索名称" rules={[{ required: true, message: '请输入线索名称' }, { max: 128, message: '最多 128 个字符' }]}>
            <Input placeholder="请输入线索名称" />
          </Form.Item>
          <Space size="large" style={{ display: 'flex' }} align="start">
            <Form.Item name="mobile" label="手机" style={{ width: 300 }}><Input placeholder="手机号" /></Form.Item>
            <Form.Item name="telephone" label="电话" style={{ width: 300 }}><Input placeholder="座机/电话" /></Form.Item>
          </Space>
          <Space size="large" style={{ display: 'flex' }} align="start">
            <Form.Item name="email" label="邮箱" style={{ width: 300 }}><Input placeholder="邮箱" /></Form.Item>
            <Form.Item name="wechat" label="微信" style={{ width: 300 }}><Input placeholder="微信号" /></Form.Item>
          </Space>
          <Space size="large" style={{ display: 'flex' }} align="start">
            <Form.Item name="qq" label="QQ" style={{ width: 300 }}><Input placeholder="QQ 号" /></Form.Item>
            <Form.Item name="contactNextTime" label="下次联系时间" style={{ width: 300 }}>
              <DatePicker showTime style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Space size="large" style={{ display: 'flex' }} align="start">
            <Form.Item name="level" label="线索级别" style={{ width: 300 }}>
              <Select allowClear placeholder="请选择" options={LEVEL_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
            </Form.Item>
            <Form.Item name="source" label="线索来源" style={{ width: 300 }}>
              <Select allowClear placeholder="请选择" options={SOURCE_OPTIONS} />
            </Form.Item>
          </Space>
          <Form.Item name="ownerUserId" label="负责人用户 ID" extra="不填则默认为当前登录用户">
            <InputNumber min={1} precision={0} style={{ width: 300 }} placeholder="可选" />
          </Form.Item>
          <Form.Item name="detailAddress" label="详细地址"><Input placeholder="请输入详细地址" /></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={3} maxLength={500} showCount /></Form.Item>
        </Form>
      </Modal>

      <FollowUpDrawer open={!!followClue} bizType={BIZ_TYPE.CLUE} bizId={followClue?.id ?? null}
        title={followClue?.name || ''} onClose={() => setFollowClue(null)} onChanged={reload} />
    </div>
  );
}
