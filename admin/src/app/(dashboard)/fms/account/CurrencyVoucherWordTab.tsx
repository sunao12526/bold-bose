'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Card, Col, Empty, Row, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { FmsCurrency, FmsVoucherWord } from './types';
import { CurrencyModal } from './CurrencyModal';
import { VoucherWordModal } from './VoucherWordModal';

interface Props {
  active: boolean;
  accountSetId?: number;
}

export const CurrencyVoucherWordTab: React.FC<Props> = ({ active, accountSetId }) => {
  const { message } = App.useApp();
  const [currencies, setCurrencies] = useState<FmsCurrency[]>([]);
  const [voucherWords, setVoucherWords] = useState<FmsVoucherWord[]>([]);
  const [loading, setLoading] = useState(false);
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);
  const [wordModalOpen, setWordModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!accountSetId) {
      setCurrencies([]);
      setVoucherWords([]);
      return;
    }
    setLoading(true);
    try {
      const [curRes, wordRes] = await Promise.all([
        axiosInstance.get<FmsCurrency[]>('/fms/currency/list', { params: { accountSetId } }),
        axiosInstance.get<FmsVoucherWord[]>('/fms/voucher-word/list', { params: { accountSetId } }),
      ]);
      setCurrencies(Array.isArray(curRes.data) ? curRes.data : []);
      setVoucherWords(Array.isArray(wordRes.data) ? wordRes.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载币别与凭证字失败');
    } finally {
      setLoading(false);
    }
  }, [accountSetId, message]);

  useEffect(() => {
    if (active) loadData();
  }, [active, loadData]);

  if (!accountSetId) {
    return <Empty description="请先在上方选择或新建财务账套" />;
  }

  const currencyColumns: ColumnsType<FmsCurrency> = [
    { title: '编码', dataIndex: 'code', key: 'code', width: 90, render: (v: string) => <Tag color="gold">{v}</Tag> },
    { title: '币别名称', dataIndex: 'name', key: 'name' },
    {
      title: '折算汇率',
      dataIndex: 'exchangeRate',
      key: 'exchangeRate',
      align: 'right',
      render: (v: number) => Number(v || 1).toFixed(4),
    },
    {
      title: '本位币',
      dataIndex: 'isBase',
      key: 'isBase',
      width: 90,
      render: (v: boolean) => (v ? <Tag color="green">是</Tag> : <Tag>否</Tag>),
    },
  ];

  const wordColumns: ColumnsType<FmsVoucherWord> = [
    { title: '凭证字', dataIndex: 'word', key: 'word', width: 90, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '打印标题', dataIndex: 'title', key: 'title' },
    {
      title: '默认',
      dataIndex: 'isDefault',
      key: 'isDefault',
      width: 90,
      render: (v: boolean) => (v ? <Tag color="green">默认</Tag> : <Tag>否</Tag>),
    },
  ];

  return (
    <>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title="币别与汇率"
            extra={
              <Space>
                <Button size="small" icon={<ReloadOutlined />} onClick={loadData} loading={loading} />
                <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setCurrencyModalOpen(true)}>
                  新增币别
                </Button>
              </Space>
            }
          >
            <Table<FmsCurrency>
              rowKey="id"
              size="small"
              loading={loading}
              columns={currencyColumns}
              dataSource={currencies}
              pagination={false}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title="凭证字配置"
            extra={
              <Space>
                <Button size="small" icon={<ReloadOutlined />} onClick={loadData} loading={loading} />
                <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setWordModalOpen(true)}>
                  新增凭证字
                </Button>
              </Space>
            }
          >
            <Table<FmsVoucherWord>
              rowKey="id"
              size="small"
              loading={loading}
              columns={wordColumns}
              dataSource={voucherWords}
              pagination={false}
            />
          </Card>
        </Col>
      </Row>

      <CurrencyModal
        open={currencyModalOpen}
        accountSetId={accountSetId}
        onClose={() => setCurrencyModalOpen(false)}
        onSuccess={loadData}
      />
      <VoucherWordModal
        open={wordModalOpen}
        accountSetId={accountSetId}
        onClose={() => setWordModalOpen(false)}
        onSuccess={loadData}
      />
    </>
  );
};
