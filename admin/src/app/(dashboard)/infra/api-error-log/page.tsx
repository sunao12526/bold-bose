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
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckOutlined,
  DownloadOutlined,
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface ApiErrorLogRecord {
  id: number;
  traceId?: string | null;
  userId?: number | null;
  userType: number;
  applicationName: string;
  requestMethod: string;
  requestUrl: string;
  requestParams?: string | null;
  userIp: string;
  userAgent: string;
  exceptionTime: string;
  exceptionName: string;
  exceptionMessage: string;
  exceptionStackTrace?: string | null;
  processStatus: number; // 0=未处理, 1=已处理, 2=已忽略
  processTime?: string | null;
  processUserId?: number | null;
  createdAt: string;
}

interface SearchValues {
  userId?: number;
  requestUrl?: string;
  exceptionName?: string;
  processStatus?: number;
}

const PROCESS_STATUS_META: Record<number, { label: string; color: string }> = {
  0: { label: '未处理', color: 'warning' },
  1: { label: '已处理', color: 'success' },
  2: { label: '已忽略', color: 'default' },
};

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

export default function ApiErrorLogPage() {
  const [searchForm] = Form.useForm<SearchValues>();
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [records, setRecords] = useState<ApiErrorLogRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<SearchValues>({});

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<ApiErrorLogRecord | null>(null);

  const buildQueryParams = (f: SearchValues) => {
    const params: Record<string, unknown> = {};
    if (f.userId !== undefined && f.userId !== null) params.userId = f.userId;
    if (f.requestUrl?.trim()) params.requestUrl = f.requestUrl.trim();
    if (f.exceptionName?.trim()) params.exceptionName = f.exceptionName.trim();
    if (f.processStatus !== undefined && f.processStatus !== null) {
      params.processStatus = f.processStatus;
    }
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
          items: ApiErrorLogRecord[];
          total: number;
        }>('/infra/api-error-log', { params });
        setRecords(res.data?.items || []);
        setTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载 API 错误日志失败');
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, filters],
  );

  useEffect(() => {
    fetchList(page, pageSize, filters);
  }, [fetchList, page, pageSize, filters]);

  const handleProcess = async (id: number, processStatus: 1 | 2) => {
    setProcessingId(id);
    try {
      const res = await axiosInstance.put<ApiErrorLogRecord>(
        `/infra/api-error-log/${id}/process`,
        { processStatus },
      );
      message.success(processStatus === 1 ? '已标记为处理完成' : '已标记为忽略');
      if (selectedRecord?.id === id && res.data) {
        setSelectedRecord(res.data);
      }
      fetchList(page, pageSize, filters);
    } catch (err: any) {
      message.error(err?.message || '更新处理状态失败');
    } finally {
      setProcessingId(null);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await axiosInstance.get('/infra/api-error-log/export-excel', {
        params: buildQueryParams(filters),
        responseType: 'blob',
      });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `API异常日志_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`;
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

  const columns: ColumnsType<ApiErrorLogRecord> = [
    { title: '日志编号', dataIndex: 'id', width: 90 },
    {
      title: '用户',
      key: 'user',
      width: 135,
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
      width: 95,
      render: (method: string) => <Tag color={getMethodColor(method)}>{method}</Tag>,
    },
    {
      title: '请求地址',
      dataIndex: 'requestUrl',
      width: 240,
      ellipsis: true,
      render: (url: string) => <Typography.Text code>{url}</Typography.Text>,
    },
    {
      title: '异常类名',
      dataIndex: 'exceptionName',
      width: 180,
      ellipsis: true,
      render: (name: string) => <Tag color="red">{name}</Tag>,
    },
    {
      title: '异常消息',
      dataIndex: 'exceptionMessage',
      ellipsis: true,
    },
    {
      title: '异常时间',
      dataIndex: 'exceptionTime',
      width: 170,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '处理状态',
      dataIndex: 'processStatus',
      width: 100,
      render: (status: number) => {
        const meta = PROCESS_STATUS_META[status] || { label: String(status), color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 210,
      render: (_: unknown, record) => (
        <Space size={4}>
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
          {record.processStatus === 0 && (
            <>
              <Popconfirm
                title="确认将该异常日志标记为「已处理」？"
                onConfirm={() => handleProcess(record.id, 1)}
                okText="确认"
                cancelText="取消"
              >
                <Button
                  type="link"
                  size="small"
                  icon={<CheckOutlined />}
                  loading={processingId === record.id}
                >
                  已处理
                </Button>
              </Popconfirm>
              <Popconfirm
                title="确认将该异常日志标记为「已忽略」？"
                onConfirm={() => handleProcess(record.id, 2)}
                okText="确认"
                cancelText="取消"
              >
                <Button
                  type="link"
                  size="small"
                  danger
                  icon={<StopOutlined />}
                  loading={processingId === record.id}
                >
                  忽略
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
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
          <Form.Item name="requestUrl" label="请求地址">
            <Input placeholder="支持模糊匹配" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="exceptionName" label="异常类名">
            <Input placeholder="如 BadRequestException" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="processStatus" label="处理状态">
            <Select
              placeholder="全部状态"
              allowClear
              style={{ width: 130 }}
              options={[
                { label: '未处理', value: 0 },
                { label: '已处理', value: 1 },
                { label: '已忽略', value: 2 },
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
        title="API 异常日志"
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
        <Table<ApiErrorLogRecord>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={records}
          scroll={{ x: 1350 }}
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
        title={`API 异常日志详情 #${selectedRecord?.id ?? ''}`}
        width={760}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        extra={
          selectedRecord?.processStatus === 0 ? (
            <Space>
              <Popconfirm
                title="确认标记为已处理？"
                onConfirm={() => handleProcess(selectedRecord.id, 1)}
                okText="确认"
                cancelText="取消"
              >
                <Button
                  type="primary"
                  size="small"
                  icon={<CheckOutlined />}
                  loading={processingId === selectedRecord.id}
                >
                  标记已处理
                </Button>
              </Popconfirm>
              <Popconfirm
                title="确认标记为已忽略？"
                onConfirm={() => handleProcess(selectedRecord.id, 2)}
                okText="确认"
                cancelText="取消"
              >
                <Button
                  danger
                  size="small"
                  icon={<StopOutlined />}
                  loading={processingId === selectedRecord.id}
                >
                  标记已忽略
                </Button>
              </Popconfirm>
            </Space>
          ) : null
        }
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
              <Descriptions.Item label="用户 IP">{selectedRecord.userIp}</Descriptions.Item>
              <Descriptions.Item label="请求地址" span={2}>
                <Typography.Text copyable code>
                  {selectedRecord.requestUrl}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="异常类名">
                <Tag color="red">{selectedRecord.exceptionName}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="异常时间">
                {dayjs(selectedRecord.exceptionTime).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="处理状态">
                <Tag color={PROCESS_STATUS_META[selectedRecord.processStatus]?.color || 'default'}>
                  {PROCESS_STATUS_META[selectedRecord.processStatus]?.label ||
                    selectedRecord.processStatus}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="处理人 ID">
                {selectedRecord.processUserId ?? '-'}
              </Descriptions.Item>
              <Descriptions.Item label="处理时间" span={2}>
                {selectedRecord.processTime
                  ? dayjs(selectedRecord.processTime).format('YYYY-MM-DD HH:mm:ss')
                  : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="User-Agent" span={2}>
                <span style={{ wordBreak: 'break-all' }}>
                  {selectedRecord.userAgent || '-'}
                </span>
              </Descriptions.Item>
            </Descriptions>

            <Card size="small" title="异常消息 (exceptionMessage)">
              <div style={{ color: '#cf1322', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                {selectedRecord.exceptionMessage || '-'}
              </div>
            </Card>

            <Card size="small" title="请求参数 (requestParams)">
              <pre
                style={{
                  margin: 0,
                  padding: 12,
                  background: '#fafafa',
                  borderRadius: 6,
                  maxHeight: 200,
                  overflow: 'auto',
                  fontSize: 12,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {formatJsonText(selectedRecord.requestParams)}
              </pre>
            </Card>

            <Card size="small" title="异常堆栈 (exceptionStackTrace)">
              <pre
                style={{
                  margin: 0,
                  padding: 12,
                  background: '#141414',
                  color: '#f5f5f5',
                  borderRadius: 6,
                  maxHeight: 340,
                  overflow: 'auto',
                  fontSize: 12,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {selectedRecord.exceptionStackTrace || '（无堆栈信息）'}
              </pre>
            </Card>
          </Space>
        )}
      </Drawer>
    </div>
  );
}
