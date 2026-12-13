'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Card, Select, Space, Tabs, Tag, Typography } from 'antd';
import { axiosInstance } from '@/lib/axios';
import { FmsAccountSet, FmsSubject } from './types';
import { AccountSetTab } from './AccountSetTab';
import { SubjectTab } from './SubjectTab';
import { CurrencyVoucherWordTab } from './CurrencyVoucherWordTab';

export default function FmsAccountPage() {
  const { message } = App.useApp();
  const [activeKey, setActiveKey] = useState('accountSet');
  const [accountSets, setAccountSets] = useState<FmsAccountSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<number | undefined>(undefined);
  const [setLoading, setSetLoading] = useState(false);
  const [subjects, setSubjects] = useState<FmsSubject[]>([]);
  const [subjectLoading, setSubjectLoading] = useState(false);

  const loadAccountSets = useCallback(
    async (preferId?: number) => {
      setSetLoading(true);
      try {
        const res = await axiosInstance.get<FmsAccountSet[]>('/fms/account-set/list');
        const list = Array.isArray(res.data) ? res.data : [];
        setAccountSets(list);
        setSelectedSetId((prev) => {
          if (preferId && list.some((s) => s.id === preferId)) return preferId;
          if (prev && list.some((s) => s.id === prev)) return prev;
          return list[0]?.id;
        });
      } catch (err: any) {
        message.error(err?.message || '加载财务账套失败');
      } finally {
        setSetLoading(false);
      }
    },
    [message],
  );

  const loadSubjects = useCallback(async () => {
    if (!selectedSetId) {
      setSubjects([]);
      return;
    }
    setSubjectLoading(true);
    try {
      const res = await axiosInstance.get<FmsSubject[]>('/fms/subject/list', {
        params: { accountSetId: selectedSetId },
      });
      setSubjects(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载会计科目失败');
    } finally {
      setSubjectLoading(false);
    }
  }, [selectedSetId, message]);

  useEffect(() => {
    loadAccountSets();
  }, [loadAccountSets]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const currentSet = useMemo(
    () => accountSets.find((item) => item.id === selectedSetId),
    [accountSets, selectedSetId],
  );

  return (
    <div style={{ padding: 24 }}>
      <Card
        title="账套与会计科目管理"
        extra={
          <Space wrap>
            <Typography.Text type="secondary">当前账套：</Typography.Text>
            <Select
              style={{ width: 240 }}
              placeholder="请选择财务账套"
              loading={setLoading}
              value={selectedSetId}
              onChange={(val) => setSelectedSetId(val)}
              options={accountSets.map((s) => ({
                value: s.id,
                label: `${s.name}（${s.currentPeriod}）`,
              }))}
            />
            {currentSet && (
              <>
                <Tag color="processing">当前期间 {currentSet.currentPeriod}</Tag>
                <Tag color="gold">本位币 {currentSet.baseCurrency}</Tag>
              </>
            )}
          </Space>
        }
      >
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={[
            {
              key: 'accountSet',
              label: '财务账套',
              children: (
                <AccountSetTab
                  accountSets={accountSets}
                  selectedSetId={selectedSetId}
                  loading={setLoading}
                  onSelectSet={(id) => {
                    setSelectedSetId(id);
                    setActiveKey('subject');
                  }}
                  onRefresh={loadAccountSets}
                />
              ),
            },
            {
              key: 'subject',
              label: `会计科目表（${subjects.length}）`,
              children: (
                <SubjectTab
                  accountSetId={selectedSetId}
                  subjects={subjects}
                  loading={subjectLoading}
                  onRefresh={loadSubjects}
                />
              ),
            },
            {
              key: 'config',
              label: '币别与凭证字',
              children: (
                <CurrencyVoucherWordTab
                  active={activeKey === 'config'}
                  accountSetId={selectedSetId}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
