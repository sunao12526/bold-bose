'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Card, DatePicker, Empty, Select, Space, Tabs, Typography } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import {
  FmsAccountSet,
  FmsFinancialStatements,
  FmsTrialBalanceResult,
} from '../account/types';
import { ReportSummaryBar } from './ReportSummaryBar';
import { TrialBalanceTab } from './TrialBalanceTab';
import { StatementsTab } from './StatementsTab';
import { ClosingTab } from './ClosingTab';

dayjs.extend(customParseFormat);

export default function FmsReportPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('trialBalance');
  const [accountSets, setAccountSets] = useState<FmsAccountSet[]>([]);
  const [accountSetId, setAccountSetId] = useState<number | undefined>(undefined);
  const [period, setPeriod] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [trialBalance, setTrialBalance] = useState<FmsTrialBalanceResult | null>(null);
  const [statements, setStatements] = useState<FmsFinancialStatements | null>(null);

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

  const loadReports = useCallback(async () => {
    if (!accountSetId) {
      setTrialBalance(null);
      setStatements(null);
      return;
    }
    setLoading(true);
    try {
      const params: Record<string, any> = { accountSetId };
      if (period) params.period = period;
      const [tbRes, stRes] = await Promise.all([
        axiosInstance.get<FmsTrialBalanceResult>('/fms/ledger/trial-balance', { params }),
        axiosInstance.get<FmsFinancialStatements>('/fms/report/statements', { params }),
      ]);
      setTrialBalance(tbRes.data || null);
      setStatements(stRes.data || null);
    } catch (err: any) {
      message.error(err?.message || '加载财务报表数据失败');
    } finally {
      setLoading(false);
    }
  }, [accountSetId, period, message]);

  useEffect(() => {
    loadAccountSets();
  }, [loadAccountSets]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const currentSet = useMemo(
    () => accountSets.find((item) => item.id === accountSetId),
    [accountSets, accountSetId],
  );

  const periodVal = period ? dayjs(period, 'YYYY-MM') : null;

  return (
    <div style={{ padding: 24 }}>
      <Card
        title="试算平衡、财务报表与期末结账"
        extra={
          <Space wrap>
            <Select
              style={{ width: 220 }}
              placeholder="选择财务账套"
              value={accountSetId}
              onChange={(id) => setAccountSetId(id)}
              options={accountSets.map((s) => ({
                value: s.id,
                label: `${s.name}（${s.currentPeriod}）`,
              }))}
            />
            <DatePicker
              picker="month"
              format="YYYY-MM"
              allowClear
              placeholder="全部期间 (ALL)"
              value={periodVal && periodVal.isValid() ? periodVal : null}
              onChange={(d) => setPeriod(d ? d.format('YYYY-MM') : undefined)}
            />
            {currentSet && period !== currentSet.currentPeriod && (
              <Button size="small" onClick={() => setPeriod(currentSet.currentPeriod)}>
                看当前期间
              </Button>
            )}
            <Button icon={<ReloadOutlined />} onClick={loadReports} loading={loading}>
              刷新
            </Button>
          </Space>
        }
      >
        {!accountSetId ? (
          <Empty description="暂无可用财务账套，请先前往「账套与会计科目」新建账套" />
        ) : (
          <>
            <ReportSummaryBar
              accountSet={currentSet}
              trialBalance={trialBalance}
              statements={statements}
            />
            <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
              当前核算口径：{period ? `指定会计期间 ${period}` : '全部已过账期间（ALL）'}，所有金额以人民币元展示（底层按整数分精确核算）。
            </Typography.Paragraph>
            <Tabs
              activeKey={activeKey}
              onChange={setActiveKey}
              items={[
                {
                  key: 'trialBalance',
                  label: '试算平衡与科目余额表',
                  children: <TrialBalanceTab data={trialBalance} loading={loading} />,
                },
                {
                  key: 'statements',
                  label: '资产负债表与利润表',
                  children: (
                    <StatementsTab
                      statements={statements}
                      trialBalance={trialBalance}
                      loading={loading}
                    />
                  ),
                },
                {
                  key: 'closing',
                  label: '会计期间与期末结账',
                  children: (
                    <ClosingTab
                      active={activeKey === 'closing'}
                      accountSet={currentSet}
                      onClosed={(updatedSet) => {
                        setAccountSets((prev) =>
                          prev.map((item) => (item.id === updatedSet.id ? updatedSet : item)),
                        );
                        setPeriod(updatedSet.currentPeriod);
                      }}
                    />
                  ),
                },
              ]}
            />
          </>
        )}
      </Card>
    </div>
  );
}
