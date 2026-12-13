'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Empty,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import { CheckCircleOutlined, LockOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import { FmsAccountSet } from '../account/types';

dayjs.extend(customParseFormat);

interface Props {
  active: boolean;
  accountSet?: FmsAccountSet;
  onClosed: (updatedSet: FmsAccountSet) => void;
}

interface PeriodCheckCounts {
  draft: number;
  audited: number;
  posted: number;
}

interface CloseReceipt {
  period: string;
  closedAt: string;
  nextPeriod: string;
}

export const ClosingTab: React.FC<Props> = ({ active, accountSet, onClosed }) => {
  const { message } = App.useApp();
  const [targetPeriod, setTargetPeriod] = useState<string>('');
  const [counts, setCounts] = useState<PeriodCheckCounts>({ draft: 0, audited: 0, posted: 0 });
  const [checking, setChecking] = useState(false);
  const [closing, setClosing] = useState(false);
  const [receipt, setReceipt] = useState<CloseReceipt | null>(null);

  useEffect(() => {
    if (accountSet?.currentPeriod) {
      setTargetPeriod(accountSet.currentPeriod);
    }
  }, [accountSet?.id, accountSet?.currentPeriod]);

  const checkPeriodVouchers = useCallback(async () => {
    if (!accountSet?.id || !targetPeriod) return;
    setChecking(true);
    try {
      const [draftRes, auditRes, postRes] = await Promise.all([
        axiosInstance.get('/fms/voucher/page', {
          params: { accountSetId: accountSet.id, period: targetPeriod, status: 10, page: 1, pageSize: 1 },
        }),
        axiosInstance.get('/fms/voucher/page', {
          params: { accountSetId: accountSet.id, period: targetPeriod, status: 20, page: 1, pageSize: 1 },
        }),
        axiosInstance.get('/fms/voucher/page', {
          params: { accountSetId: accountSet.id, period: targetPeriod, status: 30, page: 1, pageSize: 1 },
        }),
      ]);
      setCounts({
        draft: Number(draftRes.data?.total || 0),
        audited: Number(auditRes.data?.total || 0),
        posted: Number(postRes.data?.total || 0),
      });
    } catch (err: any) {
      message.error(err?.message || '检查期间凭证状态失败');
    } finally {
      setChecking(false);
    }
  }, [accountSet?.id, targetPeriod, message]);

  useEffect(() => {
    if (active) checkPeriodVouchers();
  }, [active, checkPeriodVouchers]);

  if (!accountSet) {
    return <Empty description="请先选择财务账套" />;
  }

  const unpostedTotal = counts.draft + counts.audited;
  const parsedTarget = targetPeriod ? dayjs(targetPeriod, 'YYYY-MM') : null;
  const nextMonthHint =
    parsedTarget && parsedTarget.isValid() ? parsedTarget.add(1, 'month').format('YYYY-MM') : '-';

  const handleClosePeriod = async () => {
    if (!targetPeriod) {
      message.warning('请选择待结账会计期间');
      return;
    }
    setClosing(true);
    try {
      const res = await axiosInstance.post('/fms/closing/close', {
        accountSetId: accountSet.id,
        period: targetPeriod,
      });
      const updatedSet: FmsAccountSet = res.data?.accountSet;
      const closedAt = res.data?.closing?.closedAt
        ? dayjs(res.data.closing.closedAt).format('YYYY-MM-DD HH:mm:ss')
        : dayjs().format('YYYY-MM-DD HH:mm:ss');
      setReceipt({
        period: targetPeriod,
        closedAt,
        nextPeriod: updatedSet?.currentPeriod || nextMonthHint,
      });
      message.success(`会计期间 ${targetPeriod} 结账完成，当前期间已推进至 ${updatedSet?.currentPeriod || nextMonthHint}`);
      if (updatedSet) onClosed(updatedSet);
    } catch (err: any) {
      message.error(err?.message || '期末结账失败');
    } finally {
      setClosing(false);
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Descriptions bordered size="small" column={3}>
        <Descriptions.Item label="财务账套">{accountSet.name}</Descriptions.Item>
        <Descriptions.Item label="启用期间">{accountSet.startPeriod}</Descriptions.Item>
        <Descriptions.Item label="当前活跃期间">
          <Tag color="processing">{accountSet.currentPeriod}</Tag>
        </Descriptions.Item>
      </Descriptions>

      <Card
        size="small"
        title="结账前凭证状态检查"
        extra={
          <Space>
            <Typography.Text type="secondary">结账期间：</Typography.Text>
            <DatePicker
              picker="month"
              format="YYYY-MM"
              allowClear={false}
              value={parsedTarget && parsedTarget.isValid() ? parsedTarget : null}
              onChange={(d) => d && setTargetPeriod(d.format('YYYY-MM'))}
            />
            <Button icon={<ReloadOutlined />} onClick={checkPeriodVouchers} loading={checking}>
              重新检查
            </Button>
          </Space>
        }
      >
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={8}>
            <Statistic title="草稿凭证（待审核）" value={counts.draft} valueStyle={{ color: counts.draft > 0 ? '#cf1322' : undefined }} />
          </Col>
          <Col span={8}>
            <Statistic title="已审核凭证（待过账）" value={counts.audited} valueStyle={{ color: counts.audited > 0 ? '#d46b08' : undefined }} />
          </Col>
          <Col span={8}>
            <Statistic title="已过账凭证" value={counts.posted} valueStyle={{ color: '#3f8600' }} />
          </Col>
        </Row>

        <Alert
          type={unpostedTotal === 0 ? 'success' : 'warning'}
          showIcon
          style={{ marginBottom: 16 }}
          message={
            unpostedTotal === 0
              ? `期间 [${targetPeriod}] 所有凭证均已过账，满足结账条件。结账后该期间将锁定禁止增删改过账，账套当前期间将推进至 [${nextMonthHint}]。`
              : `期间 [${targetPeriod}] 仍有 ${unpostedTotal} 张未过账凭证（草稿 ${counts.draft} 张、已审核 ${counts.audited} 张），请先在「记账凭证与过账」全部完成审核与过账。`
          }
        />

        <Popconfirm
          title={`确认对期间 [${targetPeriod}] 执行期末结账？`}
          description={`结账后期间 [${targetPeriod}] 将锁定，账套当前期间推进至 [${nextMonthHint}]。`}
          disabled={unpostedTotal > 0}
          onConfirm={handleClosePeriod}
        >
          <Button
            type="primary"
            danger
            icon={<LockOutlined />}
            loading={closing}
            disabled={unpostedTotal > 0 || !targetPeriod}
          >
            执行 {targetPeriod} 期末结账
          </Button>
        </Popconfirm>
      </Card>

      {receipt && (
        <Alert
          type="info"
          showIcon
          icon={<CheckCircleOutlined />}
          message={`最近结账回执：期间 ${receipt.period} 已于 ${receipt.closedAt} 成功结账，账套当前活跃期间已更新为 ${receipt.nextPeriod}。`}
        />
      )}
    </Space>
  );
};
