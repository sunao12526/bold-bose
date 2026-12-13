'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DownloadOutlined,
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface ApiAccessLogRecord {
  id: number;
  traceId?: string | null;
  userId?: number | null;
  userType: number;
  applicationName: string;
  requestMethod: string;
  requestUrl: string;
  requestParams?: string | null;
  responseBody?: string | null;
  userIp: string;
  userAgent: string;
  beginTime: string;
  endTime: string;
  duration: number;
  resultCode: number;
  resultMsg?: string | null;
  createdAt: string;
}

interface SearchValues {
  userId?: number;
  userType?: number;
  requestMethod?: string;
  requestUrl?: string;
  resultCode?: number;
}

function getMethodColor(method: string) {
  switch (method?.toUpperCase()) {
    case 'GET':
      return 'green';
    case 'POST':
      return 'blue';
    case 'PUT':
      return 'orange';
    case 'PATCH':
      return 'cyan';
    case 'DELETE':
      return 'red';
    default:
      return 'default';
  }
}

function formatJsonText(raw?: string | null) {
  if (!raw) return '（无）';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default function ApiAccessLogPage() {
  const [searchForm] = Form.useForm<SearchValues>();
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [records, setRecords] = useState<ApiAccessLogRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<SearchValues>({});

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<ApiAccessLogRecord | null>(null);

  const buildQueryParams = (f: SearchValues) => {
    const params: Record<string, unknown> = {};
    if (f.userId !== undefined && f.userId !== null) params.userId = f.userId;
    if (f.userType !== undefined && f.userType !== null) params.userType = f.userType;
    if (f.requestMethod) params.requestMethod = f.requestMethod;
    if (f.requestUrl?.trim()) params.requestUrl = f.requestUrl.trim();
    if (f.resultCode !== undefined && f.resultCode !== null) params.resultCode = f.resultCode;
    return params;
  };

  const fetchList = useCallback(
    async (nextPage = page, nextPageSize = pageSize, nextFilters = filters) => {
      setLoading(true);
      try {
        const params = {
          page: nextPage,
          pageSize: nextPageSize,
          ...buildQueryParams(nextFilters),
        };
        const res = await axiosInstance.get<{
          items: ApiAccessLogRecord[];
          total: number;
        }>('/infra/api-access-log', { params });
        setRecords(res.data?.items || []);
        setTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载 API 访问日志失败');
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, filters],
  );

  useEffect(() => {
    fetchList(page, pageSize, filters);
  }, [fetchList, page, pageSize, filters]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await axiosInstance.get('/infra/api-access-log/export-excel', {
        params: buildQueryParams(filters),
        responseType: 'blob',
      });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `API访问日志_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('导出 Excel 成功');
    } catch (err: any) {
      message.error(err?.message || '导出 Excel 失败');
    } finally {
      setExporting(false);
    }
  };

  const columns: ColumnsType<ApiAccessLogRecord> = [
    { title: '日志编号', dataIndex: 'id', width: 90 },
    {
      title: '用户',
      key: 'user',
      width: 140,
      render: (_: unknown, record) => (
        <Space size={4}>
          <Tag color={record.userType === 1 ? 'green' : 'blue'}>
            {record.userType === 1 ? '会员' : '管理员'}
          </Tag>
          <span>{record.userId ?? '-'}</span>
        </Space>
      ),
    },
    {
      title: '请求方法',
      dataIndex: 'requestMethod',
      width: 100,
      render: (method: string) => <Tag color={getMethodColor(method)}>{method}</Tag>,
    },
    {
      title: '请求地址',
      dataIndex: 'requestUrl',
      ellipsis: true,
      render: (url: string) => <Typography.Text code>{url}</Typography.Text>,
    },
    {
      title: '用户 IP',
      dataIndex: 'userIp',
      width: 140,
    },
    {
      title: '执行耗时',
      dataIndex: 'duration',
      width: 110,
      render: (duration: number) => (
        <span
          style={{
            color: duration >= 1000 ? '#ff4d4f' : duration >= 500 ? '#fa8c16' : undefined,
            fontWeight: duration >= 500 ? 600 : 400,
          }}
        >
          {duration} ms
        </span>
      ),
    },
    {
      title: '结果码',
      dataIndex: 'resultCode',
      width: 100,
      render: (code: number) => (
        <Tag color={code === 200 || code === 0 ? 'success' : 'error'}>{code}</Tag>
      ),
    },
    {
      title: '请求时间',
      dataIndex: 'beginTime',
      width: 175,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 90,
      render: (_: unknown, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => {
            setSelectedRecord(record);
            setDetailOpen(true);
          }}
        >
          详情
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card style={{ marginBottom: 16 }}>
        <Form
          form={searchForm}
          layout="inline"
          onFinish={(vals) => {
            setPage(1);
            setFilters(vals);
          }}
          style={{ rowGap: 12 }}
        >
          <Form.Item name="userId" label="用户编号">
            <InputNumber placeholder="用户 ID" min={1} style={{ width: 120 }} />
          </Form.Item>
          <Form.Item name="userType" label="用户类型">
            <Select
              placeholder="全部"
              allowClear
              style={{ width: 120 }}
              options={[
                { label: '管理员', value: 2 },
                { label: '会员', value: 1 },
              ]}
            />
          </Form.Item>
          <Form.Item name="requestMethod" label="请求方法">
            <Select
              placeholder="全部"
              allowClear
              style={{ width: 120 }}
              options={['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => ({
                label: m,
                value: m,
              }))}
            />
          </Form.Item>
          <Form.Item name="requestUrl" label="请求地址">
            <Input placeholder="支持模糊匹配" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="resultCode" label="结果码">
            <InputNumber placeholder="如 200" style={{ width: 110 }} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                查询
              </Button>
              <Button
                onClick={() => {
                  searchForm.resetFields();
                  setPage(1);
                  setFilters({});
                }}
              >
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card
        title="API 访问日志"
        extra={
          <Space>
            <Button
              icon={<DownloadOutlined />}
              loading={exporting}
              onClick={handleExport}
            >
              导出 Excel
            </Button>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => fetchList(page, pageSize, filters)}
            >
              刷新
            </Button>
          </Space>
        }
      >
        <Table<ApiAccessLogRecord>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={records}
          scroll={{ x: 1150 }}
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

      <Drawer
        title={`API 访问日志详情 #${selectedRecord?.id ?? ''}`}
        width={720}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
      >
        {selectedRecord && (
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="日志编号">{selectedRecord.id}</Descriptions.Item>
              <Descriptions.Item label="链路追踪 ID">
                {selectedRecord.traceId || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="应用名称">
                {selectedRecord.applicationName}
              </Descriptions.Item>
              <Descriptions.Item label="用户">
                <Space size={4}>
                  <Tag color={selectedRecord.userType === 1 ? 'green' : 'blue'}>
                    {selectedRecord.userType === 1 ? '会员' : '管理员'}
                  </Tag>
                  <span>ID: {selectedRecord.userId ?? '-'}</span>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="请求方法">
                <Tag color={getMethodColor(selectedRecord.requestMethod)}>
                  {selectedRecord.requestMethod}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="结果码">
                <Tag
                  color={
                    selectedRecord.resultCode === 200 || selectedRecord.resultCode === 0
                      ? 'success'
                      : 'error'
                  }
                >
                  {selectedRecord.resultCode}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="请求地址" span={2}>
                <Typography.Text copyable code>
                  {selectedRecord.requestUrl}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="用户 IP">{selectedRecord.userIp}</Descriptions.Item>
              <Descriptions.Item label="执行耗时">
                {selectedRecord.duration} ms
              </Descriptions.Item>
              <Descriptions.Item label="开始时间">
                {dayjs(selectedRecord.beginTime).format('YYYY-MM-DD HH:mm:ss.SSS')}
              </Descriptions.Item>
              <Descriptions.Item label="结束时间">
                {dayjs(selectedRecord.endTime).format('YYYY-MM-DD HH:mm:ss.SSS')}
              </Descriptions.Item>
              <Descriptions.Item label="结果信息" span={2}>
                {selectedRecord.resultMsg || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="User-Agent" span={2}>
                <span style={{ wordBreak: 'break-all' }}>
                  {selectedRecord.userAgent || '-'}
                </span>
              </Descriptions.Item>
            </Descriptions>

            <Card size="small" title="请求参数 (requestParams)">
              <pre
                style={{
                  margin: 0,
                  padding: 12,
                  background: '#fafafa',
                  borderRadius: 6,
                  maxHeight: 240,
                  overflow: 'auto',
                  fontSize: 12,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {formatJsonText(selectedRecord.requestParams)}
              </pre>
            </Card>

            <Card size="small" title="响应内容 (responseBody)">
              <pre
                style={{
                  margin: 0,
                  padding: 12,
                  background: '#fafafa',
                  borderRadius: 6,
                  maxHeight: 280,
                  overflow: 'auto',
                  fontSize: 12,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {formatJsonText(selectedRecord.responseBody)}
              </pre>
            </Card>
          </Space>
        )}
      </Drawer>
    </div>
  );
}
