'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Descriptions, Drawer, Popconfirm, Space, Spin, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  FmsSubject,
  FmsVoucher,
  FmsVoucherEntry,
  formatFen,
  VOUCHER_STATUS_MAP,
} from '../account/types';

interface Props {
  voucherId: number | null;
  subjects: FmsSubject[];
  onClose: () => void;
  onActionDone: () => void;
}

export const VoucherDetailDrawer: React.FC<Props> = ({
  voucherId,
  subjects,
  onClose,
  onActionDone,
}) => {
  const { message } = App.useApp();
  const [detail, setDetail] = useState<FmsVoucher | null>(null);
  const [loading, setLoading] = useState(false);
  const [operating, setOperating] = useState(false);

  const subjectMap = useMemo(() => {
    const map = new Map<number, FmsSubject>();
    subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [subjects]);

  const loadDetail = useCallback(async () => {
    if (!voucherId) {
      setDetail(null);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.get<FmsVoucher>(`/fms/voucher/${voucherId}`);
      setDetail(res.data || null);
    } catch (err: any) {
      message.error(err?.message || '获取凭证详情失败');
    } finally {
      setLoading(false);
    }
  }, [voucherId, message]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const runAction = async (type: 'audit' | 'post' | 'unpost' | 'delete') => {
    if (!detail) return;
    setOperating(true);
    try {
      if (type === 'audit') {
        await axiosInstance.put(`/fms/voucher/${detail.id}/audit`);
        message.success('凭证已审核');
      } else if (type === 'post') {
        await axiosInstance.put(`/fms/voucher/${detail.id}/post`);
        message.success('凭证已过账记入总账');
      } else if (type === 'unpost') {
        await axiosInstance.put(`/fms/voucher/${detail.id}/unpost`);
        message.success('凭证已反过账');
      } else {
        await axiosInstance.delete(`/fms/voucher/${detail.id}`);
        message.success('草稿凭证已删除');
        onClose();
        onActionDone();
        return;
      }
      await loadDetail();
      onActionDone();
    } catch (err: any) {
      message.error(err?.message || '操作失败');
    } finally {
      setOperating(false);
    }
  };

  const statusMeta = detail ? VOUCHER_STATUS_MAP[detail.status] : undefined;
  const voucherCode = detail
    ? `${detail.voucherWord}-${String(detail.voucherNo).padStart(4, '0')}`
    : '';

  const entryColumns: ColumnsType<FmsVoucherEntry> = [
    { title: '#', key: 'idx', width: 48, render: (_, __, idx) => idx + 1 },
    { title: '摘要', dataIndex: 'digest', key: 'digest' },
    {
      title: '会计科目',
      dataIndex: 'subjectId',
      key: 'subjectId',
      render: (id: number) => {
        const sub = subjectMap.get(id);
        return sub ? `${sub.code} ${sub.name}` : `科目 #${id}`;
      },
    },
    { title: '币别', dataIndex: 'currency', key: 'currency', width: 76, render: (v: string) => <Tag>{v}</Tag> },
    {
      title: '借方金额',
      dataIndex: 'debit',
      key: 'debit',
      width: 130,
      align: 'right',
      render: (v: number) => (v > 0 ? formatFen(v) : '-'),
    },
    {
      title: '贷方金额',
      dataIndex: 'credit',
      key: 'credit',
      width: 130,
      align: 'right',
      render: (v: number) => (v > 0 ? formatFen(v) : '-'),
    },
  ];

  return (
    <Drawer
      title={detail ? `记账凭证详情 · ${voucherCode}` : '记账凭证详情'}
      width={780}
      open={Boolean(voucherId)}
      onClose={onClose}
      extra={
        detail && (
          <Space>
            {detail.status === 10 && (
              <>
                <Button type="primary" loading={operating} onClick={() => runAction('audit')}>
                  审核
                </Button>
                <Popconfirm title="确认删除此草稿凭证？" onConfirm={() => runAction('delete')}>
                  <Button danger loading={operating}>
                    删除
                  </Button>
                </Popconfirm>
              </>
            )}
            {detail.status === 20 && (
              <Button type="primary" loading={operating} onClick={() => runAction('post')}>
                过账
              </Button>
            )}
            {detail.status === 30 && (
              <Popconfirm title="确认反过账该凭证？" onConfirm={() => runAction('unpost')}>
                <Button loading={operating}>反过账</Button>
              </Popconfirm>
            )}
          </Space>
        )
      }
    >
      <Spin spinning={loading}>
        {detail && (
          <>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="凭证字号">{voucherCode}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusMeta?.color || 'default'}>{statusMeta?.label || detail.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="会计期间">{detail.period}</Descriptions.Item>
              <Descriptions.Item label="凭证日期">
                {detail.voucherDate ? dayjs(detail.voucherDate).format('YYYY-MM-DD') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="附单据张数">{detail.attachments} 张</Descriptions.Item>
              <Descriptions.Item label="借贷金额">
                {formatFen(detail.totalDebit)} / {formatFen(detail.totalCredit)}
              </Descriptions.Item>
              <Descriptions.Item label="制单人 ID">{detail.creatorId}</Descriptions.Item>
              <Descriptions.Item label="审核 / 过账人 ID">
                {detail.auditorId ?? '-'} / {detail.posterId ?? '-'}
              </Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>
                {detail.remark || '-'}
              </Descriptions.Item>
            </Descriptions>

            <Typography.Title level={5} style={{ marginBottom: 12 }}>
              分录明细（{detail.entries?.length || 0} 条）
            </Typography.Title>
            <Table<FmsVoucherEntry>
              rowKey="id"
              size="small"
              pagination={false}
              columns={entryColumns}
              dataSource={detail.entries || []}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={4}>
                    <Typography.Text strong>合计</Typography.Text>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={4} align="right">
                    <Typography.Text strong>{formatFen(detail.totalDebit)}</Typography.Text>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={5} align="right">
                    <Typography.Text strong>{formatFen(detail.totalCredit)}</Typography.Text>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />
          </>
        )}
      </Spin>
    </Drawer>
  );
};
