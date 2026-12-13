'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Form, Input, Popconfirm, Select, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  FileExcelOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  REPORT_FILE_STATUS_OPTIONS,
  ReportFileRecord,
  ReportFileStatus,
  downloadRawReportFile,
  exportReportAsExcel,
} from './types';
import { FileEditModal } from './FileEditModal';
import { ReportPreviewModal } from './ReportPreviewModal';

export default function ReportFilePage() {
  const [searchForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<ReportFileRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<{ name?: string; status?: ReportFileStatus }>({});
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<ReportFileRecord | null>(null);
  const [previewId, setPreviewId] = useState<number | null>(null);

  const fetchList = useCallback(async (p = page, ps = pageSize, f = filters) => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page: p, pageSize: ps };
      if (f.name?.trim()) params.name = f.name.trim();
      if (f.status) params.status = f.status;
      const res = await axiosInstance.get<{ items: ReportFileRecord[]; total: number }>(
        '/report/file/page',
        { params },
      );
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载报表文件失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters]);

  useEffect(() => {
    fetchList(page, pageSize, filters);
  }, [fetchList, page, pageSize, filters]);

  const openEdit = async (record: ReportFileRecord) => {
    try {
      const res = await axiosInstance.get<ReportFileRecord>(`/report/file/${record.id}`);
      setEditing(res.data || record);
      setEditOpen(true);
    } catch (err: any) {
      message.error(err?.message || '加载报表详情失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/report/file/${id}`);
      message.success('删除报表文件成功');
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      message.error(err?.message || '删除报表文件失败');
    }
  };

  const detectFormat = (content: string) => {
    const t = (content || '').trim();
    if (t.startsWith('{') || t.startsWith('[')) return <Tag color="blue">JSON 模板</Tag>;
    if (t.startsWith('<')) return <Tag color="purple">HTML/XML</Tag>;
    return <Tag>文本模板</Tag>;
  };

  const columns: ColumnsType<ReportFileRecord> = [
    { title: '编号', dataIndex: 'id', width: 75 },
    { title: '报表名称', dataIndex: 'name', width: 220, ellipsis: true },
    { title: '模板格式', dataIndex: 'content', width: 110, render: (c: string) => detectFormat(c) },
    {
      title: '状态', dataIndex: 'status', width: 90,
      render: (s: ReportFileStatus) => <Tag color={s === 'ENABLE' ? 'success' : 'error'}>{s === 'ENABLE' ? '启用' : '禁用'}</Tag>,
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '更新时间', dataIndex: 'updatedAt', width: 165, render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-') },
    {
      title: '操作', key: 'actions', width: 290, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setPreviewId(record.id)}>预览</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>设计</Button>
          <Button type="link" size="small" icon={<DownloadOutlined />} onClick={() => downloadRawReportFile(record)}>下载</Button>
          <Button
            type="link"
            size="small"
            icon={<FileExcelOutlined />}
            onClick={() => {
              exportReportAsExcel(record);
              message.success('已导出 Excel 文件');
            }}
          >
            Excel
          </Button>
          <Popconfirm title="确认删除该报表文件？" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <FileExcelOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          报表模板与文件管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          统一管理报表设计模板（支持 JSON 表格配置与 HTML/XML 打印模板），提供可视化实时预览、源码下载及一键导出 Excel。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={(v) => { setPage(1); setFilters(v); }}>
            <Form.Item name="name"><Input placeholder="报表名称" allowClear style={{ width: 180 }} /></Form.Item>
            <Form.Item name="status"><Select placeholder="状态" allowClear style={{ width: 110 }} options={REPORT_FILE_STATUS_OPTIONS} /></Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button>
                <Button onClick={() => { searchForm.resetFields(); setPage(1); setFilters({}); }}>重置</Button>
              </Space>
            </Form.Item>
          </Form>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => fetchList(page, pageSize, filters)}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setEditOpen(true); }}>新建报表</Button>
          </Space>
        </div>

        <Table<ReportFileRecord>
          rowKey="id" loading={loading} columns={columns} dataSource={items} scroll={{ x: 1180 }}
          pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: (t) => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }}
        />
      </Card>

      <FileEditModal open={editOpen} editing={editing} onClose={() => setEditOpen(false)} onSuccess={() => fetchList(page, pageSize, filters)} />
      <ReportPreviewModal fileId={previewId} open={Boolean(previewId)} onClose={() => setPreviewId(null)} />
    </div>
  );
}
