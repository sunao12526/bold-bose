'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Card, Empty, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';
import {
  FmsAccountSet,
  FmsCurrency,
  FmsSubject,
  FmsVoucher,
  FmsVoucherWord,
  formatFen,
  VOUCHER_STATUS_MAP,
} from '../account/types';
import { VoucherFilterBar } from './VoucherFilterBar';
import { CreateVoucherModal } from './CreateVoucherModal';
import { VoucherDetailDrawer } from './VoucherDetailDrawer';

export default function FmsVoucherPage() {
  const { message } = App.useApp();
  const [accountSets, setAccountSets] = useState<FmsAccountSet[]>([]);
  const [accountSetId, setAccountSetId] = useState<number | undefined>(undefined);
  const [period, setPeriod] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [vouchers, setVouchers] = useState<FmsVoucher[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [subjects, setSubjects] = useState<FmsSubject[]>([]);
  const [voucherWords, setVoucherWords] = useState<FmsVoucherWord[]>([]);
  const [currencies, setCurrencies] = useState<FmsCurrency[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const loadAccountSets = useCallback(async () => {
    try {
      const res = await axiosInstance.get<FmsAccountSet[]>('/fms/account-set/list');
      const list = Array.isArray(res.data) ? res.data : [];
      setAccountSets(list);
      if (list.length > 0) {
        setAccountSetId((prev) => (prev && list.some((s) => s.id === prev) ? prev : list[0].id));
      }
    } catch (err: any) {
      message.error(err?.message || '加载财务账套失败');
    }
  }, [message]);

  const loadMeta = useCallback(async () => {
    if (!accountSetId) return;
    try {
      const [subRes, wordRes, curRes] = await Promise.all([
        axiosInstance.get<FmsSubject[]>('/fms/subject/list', { params: { accountSetId } }),
        axiosInstance.get<FmsVoucherWord[]>('/fms/voucher-word/list', { params: { accountSetId } }),
        axiosInstance.get<FmsCurrency[]>('/fms/currency/list', { params: { accountSetId } }),
      ]);
      setSubjects(Array.isArray(subRes.data) ? subRes.data : []);
      setVoucherWords(Array.isArray(wordRes.data) ? wordRes.data : []);
      setCurrencies(Array.isArray(curRes.data) ? curRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载科目与凭证字配置失败');
    }
  }, [accountSetId, message]);

  const loadVouchers = useCallback(async () => {
    if (!accountSetId) {
      setVouchers([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const params: Record<string, any> = { accountSetId, page, pageSize };
      if (period) params.period = period;
      if (status !== undefined) params.status = status;
      const res = await axiosInstance.get<{ items: FmsVoucher[]; total: number }>(
        '/fms/voucher/page',
        { params },
      );
      setVouchers(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (err: any) {
      message.error(err?.message || '加载记账凭证列表失败');
    } finally {
      setLoading(false);
    }
  }, [accountSetId, page, pageSize, period, status, message]);

  useEffect(() => {
    loadAccountSets();
  }, [loadAccountSets]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadVouchers();
  }, [loadVouchers]);

  const currentSet = useMemo(
    () => accountSets.find((item) => item.id === accountSetId),
    [accountSets, accountSetId],
  );

  const handleAction = async (id: number, action: 'audit' | 'post' | 'unpost' | 'delete') => {
    try {
      if (action === 'audit') {
        await axiosInstance.put(`/fms/voucher/${id}/audit`);
        message.success('凭证审核成功');
      } else if (action === 'post') {
        await axiosInstance.put(`/fms/voucher/${id}/post`);
        message.success('凭证已过账记入总账');
      } else if (action === 'unpost') {
        await axiosInstance.put(`/fms/voucher/${id}/unpost`);
        message.success('凭证已反过账');
      } else {
        await axiosInstance.delete(`/fms/voucher/${id}`);
        message.success('草稿凭证已删除');
      }
      loadVouchers();
    } catch (err: any) {
      message.error(err?.message || '凭证操作失败');
    }
  };

  const columns: ColumnsType<FmsVoucher> = [
    {
      title: '凭证字号',
      key: 'voucherNo',
      width: 120,
      render: (_, r) => (
        <Button type="link" style={{ padding: 0 }} onClick={() => setDetailId(r.id)}>
          {`${r.voucherWord}-${String(r.voucherNo).padStart(4, '0')}`}
        </Button>
      ),
    },
    { title: '会计期间', dataIndex: 'period', key: 'period', width: 100 },
    {
      title: '凭证日期',
      dataIndex: 'voucherDate',
      key: 'voucherDate',
      width: 115,
      render: (v: string) => (v ? dayjs(v).format('YYYY-MM-DD') : '-'),
    },
    {
      title: '摘要概览',
      key: 'digest',
      ellipsis: true,
      render: (_, r) => {
        const first = r.entries?.[0]?.digest || '-';
        const count = r.entries?.length || 0;
        return count > 1 ? `${first}（共 ${count} 条分录）` : first;
      },
    },
    {
      title: '借方总额',
      dataIndex: 'totalDebit',
      key: 'totalDebit',
      width: 135,
      align: 'right',
      render: (v: number) => <Typography.Text strong>{formatFen(v)}</Typography.Text>,
    },
    {
      title: '贷方总额',
      dataIndex: 'totalCredit',
      key: 'totalCredit',
      width: 135,
      align: 'right',
      render: (v: number) => <Typography.Text strong>{formatFen(v)}</Typography.Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 95,
      render: (v: number) => {
        const meta = VOUCHER_STATUS_MAP[v];
        return <Tag color={meta?.color || 'default'}>{meta?.label || v}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_, r) => (
        <Space size="small">
          <Button type="link" size="small" onClick={() => setDetailId(r.id)}>
            详情
          </Button>
          {r.status === 10 && (
            <>
              <Button type="link" size="small" onClick={() => handleAction(r.id, 'audit')}>
                审核
              </Button>
              <Popconfirm title="确认删除此草稿凭证？" onConfirm={() => handleAction(r.id, 'delete')}>
                <Button type="link" size="small" danger>
                  删除
                </Button>
              </Popconfirm>
            </>
          )}
          {r.status === 20 && (
            <Button type="link" size="small" onClick={() => handleAction(r.id, 'post')}>
              过账
            </Button>
          )}
          {r.status === 30 && (
            <Popconfirm title="确认反过账该凭证？" onConfirm={() => handleAction(r.id, 'unpost')}>
              <Button type="link" size="small">
                反过账
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card title="记账凭证与审核过账">
        <VoucherFilterBar
          accountSets={accountSets}
          accountSetId={accountSetId}
          period={period}
          status={status}
          loading={loading}
          onAccountSetChange={(id) => {
            setAccountSetId(id);
            setPage(1);
          }}
          onPeriodChange={(p) => {
            setPeriod(p);
            setPage(1);
          }}
          onStatusChange={(s) => {
            setStatus(s);
            setPage(1);
          }}
          onReset={() => {
            setPeriod(undefined);
            setStatus(undefined);
            setPage(1);
          }}
          onRefresh={loadVouchers}
          onCreate={() => setCreateOpen(true)}
        />

        {!accountSetId ? (
          <Empty description="暂无可用财务账套，请先前往「账套与会计科目」新建账套" />
        ) : (
          <Table<FmsVoucher>
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={vouchers}
            size="middle"
            pagination={{
              current: page,
              pageSize,
              total,
              showSizeChanger: true,
              showTotal: (t) => `共 ${t} 张凭证`,
              onChange: (p, ps) => {
                setPage(p);
                setPageSize(ps);
              },
            }}
          />
        )}
      </Card>

      <CreateVoucherModal
        open={createOpen}
        accountSet={currentSet}
        subjects={subjects}
        voucherWords={voucherWords}
        currencies={currencies}
        onClose={() => setCreateOpen(false)}
        onSuccess={loadVouchers}
      />
      <VoucherDetailDrawer
        voucherId={detailId}
        subjects={subjects}
        onClose={() => setDetailId(null)}
        onActionDone={loadVouchers}
      />
    </div>
  );
}
