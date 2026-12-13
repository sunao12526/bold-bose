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
  Modal,
  Popconfirm,
  Radio,
  Select,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  HistoryOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface PayWalletRecord {
  id: number;
  userId: number;
  userType: number; // 1=会员, 2=管理员
  balance: number; // 分
  totalExpense: number; // 分
  totalRecharge: number; // 分
  freezePrice: number; // 分
  createdAt: string;
  updatedAt: string;
}

interface PayWalletTransactionRecord {
  id: number;
  walletId: number;
  bizType: number; // 1=充值, 2=充值退款, 3=支付消费, 4=支付退款, 5=后台调整
  bizId: string;
  no: string;
  title: string;
  price: number; // 分（正入账，负扣款）
  balance: number; // 分
  createdAt: string;
}

interface PayWalletRechargePackageRecord {
  id: number;
  name: string;
  payPrice: number; // 分
  bonusPrice: number; // 分
  status: 'ENABLE' | 'DISABLE';
  createdAt: string;
  updatedAt: string;
}

const USER_TYPE_META: Record<number, { label: string; color: string }> = {
  1: { label: '会员', color: 'blue' },
  2: { label: '管理员', color: 'gold' },
};

const BIZ_TYPE_META: Record<number, { label: string; color: string }> = {
  1: { label: '钱包充值', color: 'green' },
  2: { label: '充值退款', color: 'orange' },
  3: { label: '支付消费', color: 'red' },
  4: { label: '支付退款', color: 'cyan' },
  5: { label: '后台调整', color: 'purple' },
};

function formatYuan(cents?: number | null): string {
  return `¥${(((cents ?? 0) as number) / 100).toFixed(2)}`;
}

function yuanToCents(yuan: number): number {
  return Math.round(Number(yuan) * 100);
}

export default function PayWalletPage() {
  const [activeTab, setActiveTab] = useState('wallets');

  // ================= Tab 1: 会员钱包列表 =================
  const [walletSearchForm] = Form.useForm();
  const [walletLoading, setWalletLoading] = useState(false);
  const [wallets, setWallets] = useState<PayWalletRecord[]>([]);
  const [walletTotal, setWalletTotal] = useState(0);
  const [walletPage, setWalletPage] = useState(1);
  const [walletPageSize, setWalletPageSize] = useState(20);
  const [walletFilters, setWalletFilters] = useState<{
    userId?: number;
    userType?: number;
  }>({});

  // 查询 / 初始化钱包弹窗
  const [initModalOpen, setInitModalOpen] = useState(false);
  const [initForm] = Form.useForm();
  const [initLoading, setInitLoading] = useState(false);
  const [foundWallet, setFoundWallet] = useState<PayWalletRecord | null>(null);

  // 调整余额弹窗
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustForm] = Form.useForm();
  const [adjustTarget, setAdjustTarget] = useState<PayWalletRecord | null>(null);
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);

  // 单钱包流水抽屉
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerWallet, setDrawerWallet] = useState<PayWalletRecord | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerTxs, setDrawerTxs] = useState<PayWalletTransactionRecord[]>([]);
  const [drawerTotal, setDrawerTotal] = useState(0);
  const [drawerPage, setDrawerPage] = useState(1);

  // ================= Tab 2: 钱包流水记录 =================
  const [txSearchForm] = Form.useForm();
  const [txLoading, setTxLoading] = useState(false);
  const [txList, setTxList] = useState<PayWalletTransactionRecord[]>([]);
  const [txTotal, setTxTotal] = useState(0);
  const [txPage, setTxPage] = useState(1);
  const [txPageSize, setTxPageSize] = useState(20);
  const [txWalletId, setTxWalletId] = useState<number | undefined>(undefined);

  // ================= Tab 3: 充值套餐 =================
  const [pkgLoading, setPkgLoading] = useState(false);
  const [packages, setPackages] = useState<PayWalletRechargePackageRecord[]>([]);
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [pkgForm] = Form.useForm();
  const [editingPkg, setEditingPkg] = useState<PayWalletRechargePackageRecord | null>(null);
  const [pkgSubmitting, setPkgSubmitting] = useState(false);

  const watchPayPriceYuan = Form.useWatch('payPriceYuan', pkgForm);
  const watchBonusPriceYuan = Form.useWatch('bonusPriceYuan', pkgForm);

  const fetchWallets = useCallback(
    async (
      nextPage = walletPage,
      nextPageSize = walletPageSize,
      nextFilters = walletFilters,
    ) => {
      setWalletLoading(true);
      try {
        const params: Record<string, unknown> = {
          page: nextPage,
          pageSize: nextPageSize,
        };
        if (nextFilters.userId !== undefined && nextFilters.userId !== null) {
          params.userId = nextFilters.userId;
        }
        if (nextFilters.userType !== undefined && nextFilters.userType !== null) {
          params.userType = nextFilters.userType;
        }
        const res = await axiosInstance.get<{
          items: PayWalletRecord[];
          total: number;
        }>('/pay/wallet/page', { params });
        setWallets(res.data?.items || []);
        setWalletTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载会员钱包列表失败');
      } finally {
        setWalletLoading(false);
      }
    },
    [walletPage, walletPageSize, walletFilters],
  );

  const fetchTransactions = useCallback(
    async (nextPage = txPage, nextPageSize = txPageSize, nextWalletId = txWalletId) => {
      setTxLoading(true);
      try {
        const params: Record<string, unknown> = {
          page: nextPage,
          pageSize: nextPageSize,
        };
        if (nextWalletId !== undefined && nextWalletId !== null) {
          params.walletId = nextWalletId;
        }
        const res = await axiosInstance.get<{
          items: PayWalletTransactionRecord[];
          total: number;
        }>('/pay/wallet/transaction/page', { params });
        setTxList(res.data?.items || []);
        setTxTotal(res.data?.total || 0);
      } catch (err: any) {
        message.error(err?.message || '加载钱包流水失败');
      } finally {
        setTxLoading(false);
      }
    },
    [txPage, txPageSize, txWalletId],
  );

  const fetchPackages = useCallback(async () => {
    setPkgLoading(true);
    try {
      const res = await axiosInstance.get<PayWalletRechargePackageRecord[]>(
        '/pay/wallet-recharge-package/list',
      );
      setPackages(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载充值套餐失败');
    } finally {
      setPkgLoading(false);
    }
  }, []);

  const fetchDrawerTransactions = useCallback(async (walletId: number, nextPage = 1) => {
    setDrawerLoading(true);
    try {
      const res = await axiosInstance.get<{
        items: PayWalletTransactionRecord[];
        total: number;
      }>('/pay/wallet/transaction/page', {
        params: { walletId, page: nextPage, pageSize: 15 },
      });
      setDrawerTxs(res.data?.items || []);
      setDrawerTotal(res.data?.total || 0);
      setDrawerPage(nextPage);
    } catch (err: any) {
      message.error(err?.message || '加载该钱包流水失败');
    } finally {
      setDrawerLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWallets(walletPage, walletPageSize, walletFilters);
  }, [fetchWallets, walletPage, walletPageSize, walletFilters]);

  useEffect(() => {
    fetchTransactions(txPage, txPageSize, txWalletId);
  }, [fetchTransactions, txPage, txPageSize, txWalletId]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  // 查询或初始化用户钱包
  const handleInitOrGetWallet = async () => {
    try {
      const values = await initForm.validateFields();
      setInitLoading(true);
      const res = await axiosInstance.get<PayWalletRecord>('/pay/wallet/get', {
        params: {
          userId: values.userId,
          userType: values.userType ?? 1,
        },
      });
      setFoundWallet(res.data);
      message.success('查询/初始化钱包成功');
      fetchWallets(walletPage, walletPageSize, walletFilters);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '查询钱包失败');
    } finally {
      setInitLoading(false);
    }
  };

  // 调整余额
  const openAdjustModal = (wallet: PayWalletRecord) => {
    setAdjustTarget(wallet);
    adjustForm.resetFields();
    adjustForm.setFieldsValue({
      direction: 'ADD',
      amountYuan: 10,
      title: '后台余额调整',
    });
    setAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async () => {
    if (!adjustTarget) return;
    try {
      const values = await adjustForm.validateFields();
      const cents = yuanToCents(values.amountYuan);
      if (cents <= 0) {
        message.warning('调整金额必须大于 0 元');
        return;
      }
      const signedPrice = values.direction === 'ADD' ? cents : -cents;
      setAdjustSubmitting(true);
      await axiosInstance.post('/pay/wallet/adjust-balance', {
        userId: adjustTarget.userId,
        userType: adjustTarget.userType,
        price: signedPrice,
        title: values.title?.trim() || '后台余额调整',
      });
      message.success('余额调整成功');
      setAdjustModalOpen(false);
      fetchWallets(walletPage, walletPageSize, walletFilters);
      fetchTransactions(txPage, txPageSize, txWalletId);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '余额调整失败');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  // 打开单钱包流水抽屉
  const openWalletDrawer = (wallet: PayWalletRecord) => {
    setDrawerWallet(wallet);
    setDrawerOpen(true);
    fetchDrawerTransactions(wallet.id, 1);
  };

  // 充值套餐 CRUD
  const openCreatePkg = () => {
    setEditingPkg(null);
    pkgForm.resetFields();
    pkgForm.setFieldsValue({
      payPriceYuan: 100,
      bonusPriceYuan: 10,
      status: 'ENABLE',
    });
    setPkgModalOpen(true);
  };

  const openEditPkg = (pkg: PayWalletRechargePackageRecord) => {
    setEditingPkg(pkg);
    pkgForm.resetFields();
    pkgForm.setFieldsValue({
      name: pkg.name,
      payPriceYuan: Number((pkg.payPrice / 100).toFixed(2)),
      bonusPriceYuan: Number((pkg.bonusPrice / 100).toFixed(2)),
      status: pkg.status,
    });
    setPkgModalOpen(true);
  };

  const handleSavePkg = async () => {
    try {
      const values = await pkgForm.validateFields();
      const payPrice = yuanToCents(values.payPriceYuan);
      const bonusPrice = yuanToCents(values.bonusPriceYuan ?? 0);
      if (payPrice < 1) {
        message.warning('充值金额至少为 0.01 元');
        return;
      }
      setPkgSubmitting(true);
      const payload = {
        name: values.name.trim(),
        payPrice,
        bonusPrice,
        status: values.status || 'ENABLE',
      };
      if (editingPkg) {
        await axiosInstance.put(`/pay/wallet-recharge-package/${editingPkg.id}`, payload);
        message.success('修改充值套餐成功');
      } else {
        await axiosInstance.post('/pay/wallet-recharge-package/create', payload);
        message.success('创建充值套餐成功');
      }
      setPkgModalOpen(false);
      fetchPackages();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '保存充值套餐失败');
    } finally {
      setPkgSubmitting(false);
    }
  };

  const handleDeletePkg = async (id: number) => {
    try {
      await axiosInstance.delete(`/pay/wallet-recharge-package/${id}`);
      message.success('删除充值套餐成功');
      fetchPackages();
    } catch (err: any) {
      message.error(err?.message || '删除充值套餐失败');
    }
  };

  const walletColumns: ColumnsType<PayWalletRecord> = [
    { title: '钱包编号', dataIndex: 'id', width: 95 },
    { title: '用户编号', dataIndex: 'userId', width: 100 },
    {
      title: '用户类型',
      dataIndex: 'userType',
      width: 100,
      render: (t: number) => {
        const meta = USER_TYPE_META[t] || { label: String(t), color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '当前余额',
      dataIndex: 'balance',
      width: 130,
      render: (val: number) => (
        <span style={{ color: '#cf1322', fontWeight: 600 }}>{formatYuan(val)}</span>
      ),
    },
    {
      title: '累计充值',
      dataIndex: 'totalRecharge',
      width: 130,
      render: (val: number) => (
        <span style={{ color: '#389e0d' }}>{formatYuan(val)}</span>
      ),
    },
    {
      title: '累计消费',
      dataIndex: 'totalExpense',
      width: 130,
      render: (val: number) => formatYuan(val),
    },
    {
      title: '冻结金额',
      dataIndex: 'freezePrice',
      width: 120,
      render: (val: number) => formatYuan(val),
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 170,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 190,
      render: (_: unknown, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<DollarOutlined />}
            onClick={() => openAdjustModal(record)}
          >
            调整余额
          </Button>
          <Button
            type="link"
            size="small"
            icon={<HistoryOutlined />}
            onClick={() => openWalletDrawer(record)}
          >
            流水
          </Button>
        </Space>
      ),
    },
  ];

  const txColumns: ColumnsType<PayWalletTransactionRecord> = [
    { title: '流水 ID', dataIndex: 'id', width: 85 },
    {
      title: '流水号',
      dataIndex: 'no',
      width: 220,
      render: (no: string) => (
        <Typography.Text copyable code>
          {no}
        </Typography.Text>
      ),
    },
    { title: '钱包 ID', dataIndex: 'walletId', width: 90 },
    {
      title: '业务类型',
      dataIndex: 'bizType',
      width: 110,
      render: (bizType: number) => {
        const meta = BIZ_TYPE_META[bizType] || { label: `类型 ${bizType}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '业务单号',
      dataIndex: 'bizId',
      width: 170,
      ellipsis: true,
    },
    {
      title: '流水说明',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '变动金额',
      dataIndex: 'price',
      width: 120,
      render: (price: number) => (
        <span
          style={{
            color: price >= 0 ? '#389e0d' : '#cf1322',
            fontWeight: 600,
          }}
        >
          {price >= 0 ? `+${formatYuan(price)}` : `-${formatYuan(Math.abs(price))}`}
        </span>
      ),
    },
    {
      title: '变动后余额',
      dataIndex: 'balance',
      width: 120,
      render: (bal: number) => formatYuan(bal),
    },
    {
      title: '发生时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
  ];

  const pkgColumns: ColumnsType<PayWalletRechargePackageRecord> = [
    { title: '套餐编号', dataIndex: 'id', width: 95 },
    {
      title: '套餐名称',
      dataIndex: 'name',
      width: 200,
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: '充值实付金额',
      dataIndex: 'payPrice',
      width: 140,
      render: (val: number) => (
        <span style={{ color: '#cf1322', fontWeight: 600 }}>{formatYuan(val)}</span>
      ),
    },
    {
      title: '赠送金额',
      dataIndex: 'bonusPrice',
      width: 130,
      render: (val: number) => (
        <span style={{ color: '#389e0d', fontWeight: 500 }}>{formatYuan(val)}</span>
      ),
    },
    {
      title: '实际到账总额',
      key: 'totalArrive',
      width: 140,
      render: (_: unknown, record) => (
        <Tag color="blue">{formatYuan(record.payPrice + record.bonusPrice)}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={status === 'ENABLE' ? 'success' : 'error'}>
          {status === 'ENABLE' ? '启用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 175,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 140,
      render: (_: unknown, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditPkg(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除该充值套餐？"
            onConfirm={() => handleDeletePkg(record.id)}
            okText="确认删除"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'wallets',
              label: '会员钱包列表',
              children: (
                <>
                  <Form
                    form={walletSearchForm}
                    layout="inline"
                    onFinish={(vals) => {
                      setWalletPage(1);
                      setWalletFilters(vals);
                    }}
                    style={{ marginBottom: 16, rowGap: 12 }}
                  >
                    <Form.Item name="userId" label="用户编号">
                      <InputNumber placeholder="用户 ID" min={1} style={{ width: 140 }} />
                    </Form.Item>
                    <Form.Item name="userType" label="用户类型">
                      <Select
                        placeholder="全部类型"
                        allowClear
                        style={{ width: 130 }}
                        options={[
                          { label: '会员', value: 1 },
                          { label: '管理员', value: 2 },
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
                            walletSearchForm.resetFields();
                            setWalletPage(1);
                            setWalletFilters({});
                          }}
                        >
                          重置
                        </Button>
                        <Button
                          icon={<ReloadOutlined />}
                          onClick={() =>
                            fetchWallets(walletPage, walletPageSize, walletFilters)
                          }
                        >
                          刷新
                        </Button>
                        <Button
                          type="primary"
                          icon={<WalletOutlined />}
                          onClick={() => {
                            setFoundWallet(null);
                            initForm.resetFields();
                            initForm.setFieldsValue({ userType: 1 });
                            setInitModalOpen(true);
                          }}
                        >
                          查询 / 初始化钱包
                        </Button>
                      </Space>
                    </Form.Item>
                  </Form>

                  <Table<PayWalletRecord>
                    rowKey="id"
                    loading={walletLoading}
                    columns={walletColumns}
                    dataSource={wallets}
                    scroll={{ x: 1150 }}
                    pagination={{
                      current: walletPage,
                      pageSize: walletPageSize,
                      total: walletTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 条`,
                      onChange: (p, ps) => {
                        setWalletPage(p);
                        setWalletPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
            {
              key: 'transactions',
              label: '钱包流水记录',
              children: (
                <>
                  <Form
                    form={txSearchForm}
                    layout="inline"
                    onFinish={(vals) => {
                      setTxPage(1);
                      setTxWalletId(vals.walletId ?? undefined);
                    }}
                    style={{ marginBottom: 16, rowGap: 12 }}
                  >
                    <Form.Item name="walletId" label="钱包编号">
                      <InputNumber placeholder="钱包 ID" min={1} style={{ width: 150 }} />
                    </Form.Item>
                    <Form.Item>
                      <Space>
                        <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                          查询
                        </Button>
                        <Button
                          onClick={() => {
                            txSearchForm.resetFields();
                            setTxPage(1);
                            setTxWalletId(undefined);
                          }}
                        >
                          重置
                        </Button>
                        <Button
                          icon={<ReloadOutlined />}
                          onClick={() =>
                            fetchTransactions(txPage, txPageSize, txWalletId)
                          }
                        >
                          刷新
                        </Button>
                      </Space>
                    </Form.Item>
                  </Form>

                  <Table<PayWalletTransactionRecord>
                    rowKey="id"
                    loading={txLoading}
                    columns={txColumns}
                    dataSource={txList}
                    scroll={{ x: 1250 }}
                    pagination={{
                      current: txPage,
                      pageSize: txPageSize,
                      total: txTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 条`,
                      onChange: (p, ps) => {
                        setTxPage(p);
                        setTxPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
            {
              key: 'packages',
              label: '充值套餐配置',
              children: (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      marginBottom: 16,
                    }}
                  >
                    <Space>
                      <Button icon={<ReloadOutlined />} onClick={fetchPackages}>
                        刷新
                      </Button>
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={openCreatePkg}
                      >
                        新增充值套餐
                      </Button>
                    </Space>
                  </div>

                  <Table<PayWalletRechargePackageRecord>
                    rowKey="id"
                    loading={pkgLoading}
                    columns={pkgColumns}
                    dataSource={packages}
                    scroll={{ x: 1050 }}
                    pagination={false}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* 查询/初始化钱包弹窗 */}
      <Modal
        forceRender
        title="按用户查询或初始化钱包"
        open={initModalOpen}
        onCancel={() => setInitModalOpen(false)}
        onOk={handleInitOrGetWallet}
        okText="查询 / 初始化"
        confirmLoading={initLoading}
      >
        <Form form={initForm} layout="vertical">
          <Form.Item
            name="userId"
            label="用户编号 (userId)"
            rules={[{ required: true, message: '请输入用户编号' }]}
          >
            <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入用户 ID" />
          </Form.Item>
          <Form.Item name="userType" label="用户类型" initialValue={1}>
            <Select
              options={[
                { label: '会员 (1)', value: 1 },
                { label: '管理员 (2)', value: 2 },
              ]}
            />
          </Form.Item>
        </Form>

        {foundWallet && (
          <Descriptions bordered size="small" column={2} style={{ marginTop: 12 }}>
            <Descriptions.Item label="钱包 ID">{foundWallet.id}</Descriptions.Item>
            <Descriptions.Item label="用户 ID">{foundWallet.userId}</Descriptions.Item>
            <Descriptions.Item label="当前余额">
              <span style={{ color: '#cf1322', fontWeight: 600 }}>
                {formatYuan(foundWallet.balance)}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="累计充值">
              {formatYuan(foundWallet.totalRecharge)}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* 管理员调整余额弹窗 */}
      <Modal
        forceRender
        title="管理员调整钱包余额"
        open={adjustModalOpen}
        onCancel={() => setAdjustModalOpen(false)}
        onOk={handleAdjustSubmit}
        confirmLoading={adjustSubmitting}
      >
        {adjustTarget && (
          <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="钱包 ID">{adjustTarget.id}</Descriptions.Item>
            <Descriptions.Item label="用户 ID">
              {adjustTarget.userId}（
              {USER_TYPE_META[adjustTarget.userType]?.label || adjustTarget.userType}）
            </Descriptions.Item>
            <Descriptions.Item label="当前余额" span={2}>
              <span style={{ color: '#cf1322', fontWeight: 600 }}>
                {formatYuan(adjustTarget.balance)}
              </span>
            </Descriptions.Item>
          </Descriptions>
        )}
        <Form form={adjustForm} layout="vertical">
          <Form.Item
            name="direction"
            label="调整方向"
            rules={[{ required: true }]}
          >
            <Radio.Group>
              <Radio.Button value="ADD">增加余额 (+)</Radio.Button>
              <Radio.Button value="REDUCE">扣减余额 (-)</Radio.Button>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            name="amountYuan"
            label="调整金额（元）"
            extra="提交时将自动按 1 元 = 100 分换算为分入账"
            rules={[
              { required: true, message: '请输入调整金额' },
              {
                type: 'number',
                min: 0.01,
                message: '调整金额必须大于 0.01 元',
              },
            ]}
          >
            <InputNumber
              min={0.01}
              precision={2}
              prefix="¥"
              style={{ width: '100%' }}
              placeholder="请输入金额（元）"
            />
          </Form.Item>

          <Form.Item
            name="title"
            label="变动原因 / 流水标题"
            rules={[
              { required: true, message: '请输入变动原因' },
              { max: 128, message: '最多 128 个字符' },
            ]}
          >
            <Input placeholder="例如：售后补偿、后台余额调整" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 单钱包流水抽屉 */}
      <Drawer
        title={
          drawerWallet
            ? `钱包流水明细（钱包 #${drawerWallet.id} / 用户 #${drawerWallet.userId}）`
            : '钱包流水明细'
        }
        width={820}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        {drawerWallet && (
          <Space size={32} style={{ marginBottom: 16 }}>
            <Statistic
              title="当前余额"
              value={(drawerWallet.balance / 100).toFixed(2)}
              prefix="¥"
              valueStyle={{ color: '#cf1322' }}
            />
            <Statistic
              title="累计充值"
              value={(drawerWallet.totalRecharge / 100).toFixed(2)}
              prefix="¥"
              valueStyle={{ color: '#389e0d' }}
            />
            <Statistic
              title="累计消费"
              value={(drawerWallet.totalExpense / 100).toFixed(2)}
              prefix="¥"
            />
          </Space>
        )}

        <Table<PayWalletTransactionRecord>
          rowKey="id"
          size="small"
          loading={drawerLoading}
          dataSource={drawerTxs}
          columns={[
            {
              title: '流水号',
              dataIndex: 'no',
              width: 190,
              render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
            },
            {
              title: '业务类型',
              dataIndex: 'bizType',
              width: 100,
              render: (bizType: number) => {
                const meta = BIZ_TYPE_META[bizType] || {
                  label: String(bizType),
                  color: 'default',
                };
                return <Tag color={meta.color}>{meta.label}</Tag>;
              },
            },
            { title: '说明', dataIndex: 'title', ellipsis: true },
            {
              title: '变动金额',
              dataIndex: 'price',
              width: 105,
              render: (price: number) => (
                <span
                  style={{
                    color: price >= 0 ? '#389e0d' : '#cf1322',
                    fontWeight: 600,
                  }}
                >
                  {price >= 0
                    ? `+${formatYuan(price)}`
                    : `-${formatYuan(Math.abs(price))}`}
                </span>
              ),
            },
            {
              title: '变动后余额',
              dataIndex: 'balance',
              width: 105,
              render: (bal: number) => formatYuan(bal),
            },
            {
              title: '时间',
              dataIndex: 'createdAt',
              width: 155,
              render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm:ss'),
            },
          ]}
          pagination={{
            current: drawerPage,
            pageSize: 15,
            total: drawerTotal,
            onChange: (p) => {
              if (drawerWallet) fetchDrawerTransactions(drawerWallet.id, p);
            },
          }}
        />
      </Drawer>

      {/* 充值套餐新增 / 编辑弹窗 */}
      <Modal
        forceRender
        title={editingPkg ? '编辑充值套餐' : '新增充值套餐'}
        open={pkgModalOpen}
        onCancel={() => setPkgModalOpen(false)}
        onOk={handleSavePkg}
        confirmLoading={pkgSubmitting}
      >
        <Form form={pkgForm} layout="vertical">
          <Form.Item
            name="name"
            label="套餐名称"
            rules={[
              { required: true, message: '请输入套餐名称' },
              { max: 64, message: '套餐名称不能超过 64 个字符' },
            ]}
          >
            <Input placeholder="例如：充 100 送 10" />
          </Form.Item>

          <Form.Item
            name="payPriceYuan"
            label="充值实付金额（元）"
            rules={[
              { required: true, message: '请输入充值实付金额' },
              { type: 'number', min: 0.01, message: '金额必须大于 0.01 元' },
            ]}
          >
            <InputNumber
              min={0.01}
              precision={2}
              prefix="¥"
              style={{ width: '100%' }}
              placeholder="请输入实付金额（元）"
            />
          </Form.Item>

          <Form.Item
            name="bonusPriceYuan"
            label="赠送金额（元）"
            rules={[{ type: 'number', min: 0, message: '赠送金额不能小于 0' }]}
          >
            <InputNumber
              min={0}
              precision={2}
              prefix="¥"
              style={{ width: '100%' }}
              placeholder="请输入赠送金额（元，可为 0）"
            />
          </Form.Item>

          <div
            style={{
              marginBottom: 16,
              padding: '8px 12px',
              background: '#f5f5f5',
              borderRadius: 6,
              fontSize: 13,
            }}
          >
            预计到账总额：
            <strong style={{ color: '#1677ff', marginLeft: 4 }}>
              ¥
              {(
                (Number(watchPayPriceYuan) || 0) + (Number(watchBonusPriceYuan) || 0)
              ).toFixed(2)}
            </strong>
            （系统将以分单位保存）
          </div>

          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select
              options={[
                { label: '启用', value: 'ENABLE' },
                { label: '禁用', value: 'DISABLE' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
