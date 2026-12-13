'use client';

import React, { useEffect, useState } from 'react';
import { Button, Descriptions, Empty, Modal, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import { DownloadOutlined, FileExcelOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  ReportFileRecord,
  downloadRawReportFile,
  exportReportAsExcel,
  parseReportTableData,
} from './types';

interface Props {
  fileId: number | null;
  open: boolean;
  onClose: () => void;
}

export const ReportPreviewModal: React.FC<Props> = ({ fileId, open, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState<ReportFileRecord | null>(null);

  useEffect(() => {
    if (!open || !fileId) return;
    let cancelled = false;
    setLoading(true);
    axiosInstance
      .get<ReportFileRecord>(`/report/file/${fileId}`)
      .then((res) => {
        if (!cancelled) setRecord(res.data);
      })
      .catch((err: any) => {
        if (!cancelled) message.error(err?.message || '获取报表详情失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, fileId]);

  const tableData = record ? parseReportTableData(record.content || '') : null;
  const trimmed = (record?.content || '').trim();
  const isHtml = !tableData && trimmed.startsWith('<') && trimmed.endsWith('>');

  const handleExportExcel = () => {
    if (!record) return;
    const isStructured = exportReportAsExcel(record);
    message.success(isStructured ? '已导出结构化 Excel 报表' : '已将报表模板内容导出为 Excel');
  };

  return (
    <Modal
      title={record ? `报表预览：${record.name}` : '报表预览'}
      open={open}
      onCancel={onClose}
      loading={loading}
      width={820}
      footer={
        record ? (
          <Space>
            <Button icon={<DownloadOutlined />} onClick={() => downloadRawReportFile(record)}>
              导出源文件
            </Button>
            <Button type="primary" icon={<FileExcelOutlined />} onClick={handleExportExcel}>
              导出 Excel (.xlsx)
            </Button>
            <Button onClick={onClose}>关闭</Button>
          </Space>
        ) : null
      }
    >
      {record ? (
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="报表编号">{record.id}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={record.status === 'ENABLE' ? 'success' : 'error'}>
                {record.status === 'ENABLE' ? '启用' : '禁用'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="更新时间">{dayjs(record.updatedAt).format('YYYY-MM-DD HH:mm:ss')}</Descriptions.Item>
            <Descriptions.Item label="创建人">{record.creatorId ? `用户 #${record.creatorId}` : '-'}</Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>{record.remark || '-'}</Descriptions.Item>
          </Descriptions>

          <Tabs
            items={[
              {
                key: 'render',
                label: '可视化预览',
                children: tableData ? (
                  <div>
                    {tableData.title && <Typography.Title level={5} style={{ textAlign: 'center', marginBottom: 4 }}>{tableData.title}</Typography.Title>}
                    {tableData.subtitle && <div style={{ textAlign: 'center', color: '#8c8c8c', fontSize: 12, marginBottom: 12 }}>{tableData.subtitle}</div>}
                    <Table
                      size="small"
                      bordered
                      rowKey={(_, idx) => String(idx)}
                      columns={tableData.columns}
                      dataSource={tableData.rows}
                      pagination={false}
                    />
                  </div>
                ) : isHtml ? (
                  <iframe
                    title="报表 HTML 预览"
                    srcDoc={record.content}
                    sandbox=""
                    style={{ width: '100%', height: 360, border: '1px solid #d9d9d9', borderRadius: 6, background: '#fff' }}
                  />
                ) : (
                  <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, maxHeight: 360, overflow: 'auto', fontSize: 12, margin: 0 }}>
                    {record.content}
                  </pre>
                ),
              },
              {
                key: 'source',
                label: '模板源码',
                children: (
                  <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, maxHeight: 360, overflow: 'auto', fontSize: 12, margin: 0 }}>
                    {record.content}
                  </pre>
                ),
              },
            ]}
          />
        </Space>
      ) : (
        <Empty description="暂无报表内容" />
      )}
    </Modal>
  );
};
