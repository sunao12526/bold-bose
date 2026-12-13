'use client';

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Progress,
  Radio,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
} from 'antd';
import {
  EditOutlined,
  EyeOutlined,
  HistoryOutlined,
  PlusOutlined,
  ReloadOutlined,
  ScissorOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

type CommonStatus = 'ENABLE' | 'DISABLE';

interface BargainActivityRecord {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  status: CommonStatus;
  spuId: number;
  skuId: number;
  bargainFirstPrice: number; // 起始价（分）
  bargainMinPrice: number; // 底价（分）
  stock: number;
  totalStock: number;
  helpMaxCount: number;
  bargainCount: number;
  totalLimitCount: number;
  randomMinPrice: number; // 分
  randomMaxPrice: number; // 分
  createdAt: string;
}

interface BargainRecordItem {
  id: number;
  activityId: number;
  userId: number;
  spuId: number;
  skuId: number;
  bargainFirstPrice: number; // 分
  bargainPrice: number; // 当前砍后价（分）
  status: number; // 1=砍价中, 2=砍价成功, 3=砍价失败
  orderId?: number | null;
  endTime: string;
  createdAt: string;
}

interface SkuOption {
  id: number;
  price: number; // 分
  stock: number;
  properties?: Array<{ propertyName?: string; valueName?: string }>;
}

interface SpuOption {
  id: number;
  name: string;
  skus?: SkuOption[];
}

const BARGAIN_STATUS_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '砍价中', color: 'processing' },
  2: { label: '砍价成功', color: 'success' },
  3: { label: '砍价失败', color: 'error' },
};

const formatYuan = (cents?: number | null) => `¥${((cents ?? 0) / 100).toFixed(2)}`;

const formatSkuLabel = (sku: SkuOption) => {
  const specs = Array.isArray(sku.properties)
    ? sku.properties
        .map((p) => [p.propertyName, p.valueName].filter(Boolean).join(':'))
        .filter(Boolean)
        .join(' / ')
    : '';
  return `SKU #${sku.id}${specs ? ` (${specs})` : ''} - 原价 ${formatYuan(sku.price)}`;
};

export default function MallBargainPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<'activity' | 'record'>('activity');

  const [spuList, setSpuList] = useState<SpuOption[]>([]);
  const [activityOptions, setActivityOptions] = useState<BargainActivityRecord[]>([]);

  // ==================== 砍价活动状态 ====================
  const [activityList, setActivityList] = useState<BargainActivityRecord[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [activityPageSize, setActivityPageSize] = useState(10);
  const [activityFilters, setActivityFilters] = useState<{
    name?: string;
    status?: CommonStatus;
  }>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<BargainActivityRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSpuId, setSelectedSpuId] = useState<number | undefined>(undefined);
  const [form] = Form.useForm();

  // ==================== 砍价记录状态 ====================
  const [recordList, setRecordList] = useState<BargainRecordItem[]>([]);
  const [recordTotal, setRecordTotal] = useState(0);
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordPage, setRecordPage] = useState(1);
  const [recordPageSize, setRecordPageSize] = useState(10);
  const [recordFilters, setRecordFilters] = useState<{
    activityId?: number;
    status?: number;
  }>({});
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [detailRecord, setDetailRecord] = useState<BargainRecordItem | null>(null);

  const loadDictionaries = useCallback(async () => {
    try {
      const [spuRes, actRes] = await Promise.all([
        axiosInstance.get('/mall/spu', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/mall/bargain/activity/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      setSpuList(Array.isArray(spuRes.data?.items) ? spuRes.data.items : []);
      setActivityOptions(Array.isArray(actRes.data?.items) ? actRes.data.items : []);
    } catch {
      // 忽略字典加载错误
    }
  }, []);

  useEffect(() => {
    loadDictionaries();
  }, [loadDictionaries]);

  const fetchActivities = useCallback(async () => {
    setActivityLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: activityPage,
        pageSize: activityPageSize,
      };
      if (activityFilters.name?.trim()) params.name = activityFilters.name.trim();
      if (activityFilters.status) params.status = activityFilters.status;

      const res = await axiosInstance.get('/mall/bargain/activity/page', { params });
      setActivityList(Array.isArray(res.data?.items) ? res.data.items : []);
      setActivityTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载砍价活动失败');
    } finally {
      setActivityLoading(false);
    }
  }, [activityPage, activityPageSize, activityFilters, message]);

  const fetchRecords = useCallback(async () => {
    setRecordLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: recordPage,
        pageSize: recordPageSize,
      };
      if (recordFilters.activityId !== undefined) params.activityId = recordFilters.activityId;
      if (recordFilters.status !== undefined) params.status = recordFilters.status;

      const res = await axiosInstance.get('/mall/bargain/record/page', { params });
      setRecordList(Array.isArray(res.data?.items) ? res.data.items : []);
      setRecordTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载砍价记录失败');
    } finally {
      setRecordLoading(false);
    }
  }, [recordPage, recordPageSize, recordFilters, message]);

  useEffect(() => {
    if (activeTab === 'activity') {
      fetchActivities();
    } else {
      fetchRecords();
    }
  }, [activeTab, fetchActivities, fetchRecords]);

  const openActivityModal = (record?: BargainActivityRecord) => {
    if (record) {
      setEditingActivity(record);
      setSelectedSpuId(record.spuId);
      form.setFieldsValue({
        name: record.name,
        timeRange: [dayjs(record.startTime), dayjs(record.endTime)],
        status: record.status,
        spuId: record.spuId,
        skuId: record.skuId,
        bargainFirstPriceYuan: Number((record.bargainFirstPrice / 100).toFixed(2)),
        bargainMinPriceYuan: Number((record.bargainMinPrice / 100).toFixed(2)),
        stock: record.stock,
        helpMaxCount: record.helpMaxCount,
        bargainCount: record.bargainCount,
        totalLimitCount: record.totalLimitCount,
        randomMinPriceYuan: Number((record.randomMinPrice / 100).toFixed(2)),
        randomMaxPriceYuan: Number((record.randomMaxPrice / 100).toFixed(2)),
      });
    } else {
      setEditingActivity(null);
      setSelectedSpuId(undefined);
      form.resetFields();
      form.setFieldsValue({
        status: 'ENABLE',
        timeRange: [dayjs().startOf('hour'), dayjs().add(14, 'day').endOf('day')],
        bargainFirstPriceYuan: 99,
        bargainMinPriceYuan: 19.9,
        stock: 50,
        helpMaxCount: 10,
        bargainCount: 5,
        totalLimitCount: 1,
        randomMinPriceYuan: 1,
        randomMaxPriceYuan: 10,
      });
    }
    setModalOpen(true);
  };

  const handleSpuChange = (spuId: number) => {
    setSelectedSpuId(spuId);
    const spu = spuList.find((s) => s.id === spuId);
    if (spu?.skus && spu.skus.length > 0) {
      const firstSku = spu.skus[0];
      form.setFieldsValue({
        skuId: firstSku.id,
        bargainFirstPriceYuan: Number((firstSku.price / 100).toFixed(2)),
        bargainMinPriceYuan: Number((Math.round(firstSku.price * 0.5) / 100).toFixed(2)),
      });
    } else {
      form.setFieldsValue({ skuId: undefined });
    }
  };

  const handleSubmit = async (values: any) => {
    const firstPrice = Math.round(Number(values.bargainFirstPriceYuan) * 100);
    const minPrice = Math.round(Number(values.bargainMinPriceYuan) * 100);
    const randomMin = Math.round(Number(values.randomMinPriceYuan) * 100);
    const randomMax = Math.round(Number(values.randomMaxPriceYuan) * 100);

    if (minPrice >= firstPrice) {
      message.warning('砍价底价必须低于起始价');
      return;
    }
    if (randomMax < randomMin) {
      message.warning('单次最大砍价金额不能小于最小砍价金额');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: values.name.trim(),
        startTime: values.timeRange[0].toISOString(),
        endTime: values.timeRange[1].toISOString(),
        status: values.status as CommonStatus,
        spuId: Number(values.spuId),
        skuId: Number(values.skuId),
        bargainFirstPrice: Math.max(1, firstPrice),
        bargainMinPrice: Math.max(0, minPrice),
        stock: Math.max(1, Number(values.stock)),
        helpMaxCount: Number(values.helpMaxCount ?? 10),
        bargainCount: Number(values.bargainCount ?? 5),
        totalLimitCount: Number(values.totalLimitCount ?? 1),
        randomMinPrice: Math.max(1, randomMin),
        randomMaxPrice: Math.max(1, randomMax),
      };

      if (editingActivity) {
        await axiosInstance.put(`/mall/bargain/activity/${editingActivity.id}`, payload);
        message.success('更新砍价活动成功');
      } else {
        await axiosInstance.post('/mall/bargain/activity', payload);
        message.success('创建砍价活动成功');
      }
      setModalOpen(false);
      fetchActivities();
      loadDictionaries();
    } catch (err: any) {
      message.error(err?.message || '保存砍价活动失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseActivity = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/bargain/activity/${id}/close`);
      message.success('砍价活动已关闭');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '关闭砍价活动失败');
    }
  };

  const handleEnableActivity = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/bargain/activity/${id}`, { status: 'ENABLE' });
      message.success('砍价活动已开启');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '开启砍价活动失败');
    }
  };

  const getSpuName = (spuId: number) => {
    const spu = spuList.find((s) => s.id === spuId);
    return spu ? `${spu.name} (#${spuId})` : `商品 #${spuId}`;
  };

  const getActivityById = (activityId: number) =>
    activityOptions.find((a) => a.id === activityId);

  const selectedSpu = spuList.find((s) => s.id === selectedSpuId);
  const availableSkus = selectedSpu?.skus || [];

  const activityColumns: ColumnsType<BargainActivityRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '砍价活动 / 商品',
      key: 'name',
      width: 220,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, color: '#1677ff' }}>{record.name}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>
            {getSpuName(record.spuId)} · SKU #{record.skuId}
          </div>
        </div>
      ),
    },
    {
      title: '起始价 / 砍价底价',
      key: 'price',
      width: 170,
      render: (_, record) => (
        <div>
          <div>
            底价：<strong style={{ color: '#cf1322' }}>{formatYuan(record.bargainMinPrice)}</strong>
          </div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>
            起始价：{formatYuan(record.bargainFirstPrice)}
          </div>
        </div>
      ),
    },
    {
      title: '助力规则',
      key: 'rules',
      width: 190,
      render: (_, record) => (
        <div style={{ fontSize: 12 }}>
          <div>
            单刀随机：{formatYuan(record.randomMinPrice)} ~ {formatYuan(record.randomMaxPrice)}
          </div>
          <div>
            需砍 {record.bargainCount} 刀 · 限购 {record.totalLimitCount} 次 · 帮砍上限{' '}
            {record.helpMaxCount}
          </div>
        </div>
      ),
    },
    {
      title: '活动库存',
      key: 'stock',
      width: 145,
      render: (_, record) => {
        const pct =
          record.totalStock > 0
            ? Math.round((record.stock / record.totalStock) * 100)
            : 0;
        return (
          <div>
            <Progress percent={pct} size="small" />
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              剩余 {record.stock} / 总 {record.totalStock}
            </div>
          </div>
        );
      },
    },
    {
      title: '活动时间',
      key: 'time',
      width: 180,
      render: (_, record) => (
        <div style={{ fontSize: 12 }}>
          <div>起：{dayjs(record.startTime).format('YYYY-MM-DD HH:mm')}</div>
          <div>止：{dayjs(record.endTime).format('YYYY-MM-DD HH:mm')}</div>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (status: CommonStatus) => (
        <Tag color={status === 'ENABLE' ? 'green' : 'default'}>
          {status === 'ENABLE' ? '开启中' : '已关闭'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 210,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openActivityModal(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
            size="small"
            icon={<HistoryOutlined />}
            onClick={() => {
              setRecordFilters({ activityId: record.id });
              setRecordPage(1);
              setActiveTab('record');
            }}
          >
            记录
          </Button>
          {record.status === 'ENABLE' ? (
            <Popconfirm
              title="确定关闭该砍价活动吗？"
              onConfirm={() => handleCloseActivity(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" danger icon={<StopOutlined />}>
                关闭
              </Button>
            </Popconfirm>
          ) : (
            <Button
              type="link"
              size="small"
              onClick={() => handleEnableActivity(record.id)}
            >
              开启
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const recordColumns: ColumnsType<BargainRecordItem> = [
    { title: '记录 ID', dataIndex: 'id', width: 85 },
    {
      title: '砍价活动',
      key: 'activity',
      width: 210,
      render: (_, record) => {
        const act = getActivityById(record.activityId);
        return (
          <div>
            <div style={{ fontWeight: 500 }}>
              {act ? act.name : `活动 #${record.activityId}`}
            </div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              SPU #{record.spuId} · SKU #{record.skuId}
            </div>
          </div>
        );
      },
    },
    {
      title: '发起会员',
      dataIndex: 'userId',
      width: 110,
      render: (uid: number) => <Tag color="blue">会员 #{uid}</Tag>,
    },
    {
      title: '砍价进度',
      key: 'progress',
      width: 220,
      render: (_, record) => {
        const act = getActivityById(record.activityId);
        const minPrice = act?.bargainMinPrice ?? 0;
        const targetGap = Math.max(1, record.bargainFirstPrice - minPrice);
        const cut = Math.max(0, record.bargainFirstPrice - record.bargainPrice);
        const pct = Math.min(100, Math.round((cut / targetGap) * 100));
        return (
          <div>
            <Progress percent={pct} size="small" />
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              原价 {formatYuan(record.bargainFirstPrice)} → 当前{' '}
              <strong style={{ color: '#cf1322' }}>{formatYuan(record.bargainPrice)}</strong>（已砍{' '}
              {formatYuan(cut)}）
            </div>
          </div>
        );
      },
    },
    {
      title: '砍价状态',
      dataIndex: 'status',
      width: 105,
      render: (status: number) => {
        const meta = BARGAIN_STATUS_MAP[status] || { label: `状态 ${status}`, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: '关联订单',
      dataIndex: 'orderId',
      width: 100,
      render: (orderId?: number | null) => (orderId ? <Tag color="cyan">#{orderId}</Tag> : '-'),
    },
    {
      title: '发起 / 截止时间',
      key: 'time',
      width: 185,
      render: (_, record) => (
        <div style={{ fontSize: 12 }}>
          <div>发起：{dayjs(record.createdAt).format('YYYY-MM-DD HH:mm')}</div>
          <div>截止：{dayjs(record.endTime).format('YYYY-MM-DD HH:mm')}</div>
        </div>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 90,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => {
            setDetailRecord(record);
            setDetailDrawerOpen(true);
          }}
        >
          详情
        </Button>
      ),
    },
  ];

  const detailActivity = detailRecord ? getActivityById(detailRecord.activityId) : undefined;

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div
        style={{
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            <ScissorOutlined style={{ marginRight: 8, color: '#eb2f96' }} />
            砍价活动管理
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            配置好友助力砍价活动（起始价、底价、单次随机砍价区间与库存），查询用户砍价进度记录。
          </p>
        </div>
        {activeTab === 'activity' && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openActivityModal()}
          >
            新建砍价活动
          </Button>
        )}
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'activity' | 'record')}
          items={[
            {
              key: 'activity',
              label: (
                <span>
                  <ScissorOutlined /> 砍价活动配置
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索砍价活动名称"
                      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ width: 220 }}
                      allowClear
                      value={activityFilters.name}
                      onChange={(e) => {
                        setActivityPage(1);
                        setActivityFilters((p) => ({ ...p, name: e.target.value }));
                      }}
                    />
                    <Select
                      placeholder="活动状态"
                      style={{ width: 130 }}
                      allowClear
                      value={activityFilters.status}
                      onChange={(val) => {
                        setActivityPage(1);
                        setActivityFilters((p) => ({ ...p, status: val }));
                      }}
                      options={[
                        { label: '开启中', value: 'ENABLE' },
                        { label: '已关闭', value: 'DISABLE' },
                      ]}
                    />
                    <Button icon={<ReloadOutlined />} onClick={fetchActivities}>
                      刷新
                    </Button>
                  </Space>

                  <Table
                    rowKey="id"
                    loading={activityLoading}
                    columns={activityColumns}
                    dataSource={activityList}
                    scroll={{ x: 1260 }}
                    pagination={{
                      current: activityPage,
                      pageSize: activityPageSize,
                      total: activityTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 个砍价活动`,
                      onChange: (p, ps) => {
                        setActivityPage(p);
                        setActivityPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
            {
              key: 'record',
              label: (
                <span>
                  <HistoryOutlined /> 砍价记录明细
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Select
                      placeholder="按砍价活动筛选"
                      style={{ width: 240 }}
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      value={recordFilters.activityId}
                      onChange={(val) => {
                        setRecordPage(1);
                        setRecordFilters((p) => ({ ...p, activityId: val }));
                      }}
                      options={activityOptions.map((a) => ({
                        label: `[#${a.id}] ${a.name}`,
                        value: a.id,
                      }))}
                    />
                    <Select
                      placeholder="砍价状态"
                      style={{ width: 140 }}
                      allowClear
                      value={recordFilters.status}
                      onChange={(val) => {
                        setRecordPage(1);
                        setRecordFilters((p) => ({ ...p, status: val }));
                      }}
                      options={[
                        { label: '砍价中', value: 1 },
                        { label: '砍价成功', value: 2 },
                        { label: '砍价失败', value: 3 },
                      ]}
                    />
                    <Button icon={<ReloadOutlined />} onClick={fetchRecords}>
                      刷新
                    </Button>
                  </Space>

                  <Table
                    rowKey="id"
                    loading={recordLoading}
                    columns={recordColumns}
                    dataSource={recordList}
                    scroll={{ x: 1120 }}
                    pagination={{
                      current: recordPage,
                      pageSize: recordPageSize,
                      total: recordTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 条砍价记录`,
                      onChange: (p, ps) => {
                        setRecordPage(p);
                        setRecordPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* 新建/编辑砍价活动弹窗 */}
      <Modal
        forceRender
        title={editingActivity ? '编辑砍价活动' : '新建砍价活动'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={720}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="活动名称"
                rules={[
                  { required: true, message: '请输入砍价活动名称' },
                  { max: 128, message: '最多 128 个字符' },
                ]}
              >
                <Input placeholder="如：好友助力 1 元砍好物" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="timeRange"
                label="活动有效时间"
                rules={[{ required: true, message: '请选择活动时间范围' }]}
              >
                <DatePicker.RangePicker showTime style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="spuId"
                label="选择商品 (SPU)"
                rules={[{ required: true, message: '请选择商品' }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="请选择商品"
                  onChange={handleSpuChange}
                  options={spuList.map((s) => ({
                    label: `[#${s.id}] ${s.name}`,
                    value: s.id,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="skuId"
                label="选择规格 (SKU)"
                rules={[{ required: true, message: '请选择或填写 SKU ID' }]}
              >
                {availableSkus.length > 0 ? (
                  <Select
                    placeholder="请选择 SKU 规格"
                    options={availableSkus.map((sku) => ({
                      label: formatSkuLabel(sku),
                      value: sku.id,
                    }))}
                  />
                ) : (
                  <InputNumber
                    min={1}
                    precision={0}
                    style={{ width: '100%' }}
                    placeholder="请输入 SKU ID"
                  />
                )}
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="bargainFirstPriceYuan"
                label="砍价起始价 (元)"
                rules={[{ required: true, message: '请输入起始价' }]}
              >
                <InputNumber min={0.01} precision={2} prefix="¥" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="bargainMinPriceYuan"
                label="砍价底价 (元)"
                rules={[{ required: true, message: '请输入底价' }]}
              >
                <InputNumber min={0} precision={2} prefix="¥" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="stock"
                label="活动库存"
                rules={[{ required: true, message: '请输入活动库存' }]}
              >
                <InputNumber min={1} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="randomMinPriceYuan"
                label="单刀最小砍价 (元)"
                rules={[{ required: true, message: '请输入最小砍价' }]}
              >
                <InputNumber min={0.01} precision={2} prefix="¥" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="randomMaxPriceYuan"
                label="单刀最大砍价 (元)"
                rules={[{ required: true, message: '请输入最大砍价' }]}
              >
                <InputNumber min={0.01} precision={2} prefix="¥" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="bargainCount"
                label="最大助力人数 (刀)"
                rules={[{ required: true, message: '请输入助力人数上限' }]}
              >
                <InputNumber min={1} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="helpMaxCount" label="单用户帮砍上限">
                <InputNumber min={1} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="totalLimitCount" label="每人限购次数">
                <InputNumber min={1} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="status" label="活动状态">
                <Radio.Group buttonStyle="solid">
                  <Radio.Button value="ENABLE">开启</Radio.Button>
                  <Radio.Button value="DISABLE">关闭</Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* 砍价记录详情抽屉 */}
      <Drawer
        title={detailRecord ? `砍价记录详情 #${detailRecord.id}` : '砍价记录详情'}
        width={520}
        open={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
      >
        {detailRecord && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="记录 ID">{detailRecord.id}</Descriptions.Item>
            <Descriptions.Item label="所属活动">
              {detailActivity
                ? `${detailActivity.name} (#${detailRecord.activityId})`
                : `活动 #${detailRecord.activityId}`}
            </Descriptions.Item>
            <Descriptions.Item label="发起会员 ID">#{detailRecord.userId}</Descriptions.Item>
            <Descriptions.Item label="商品 / SKU">
              {getSpuName(detailRecord.spuId)} / SKU #{detailRecord.skuId}
            </Descriptions.Item>
            <Descriptions.Item label="起始价">
              {formatYuan(detailRecord.bargainFirstPrice)}
            </Descriptions.Item>
            <Descriptions.Item label="当前砍后价">
              <strong style={{ color: '#cf1322' }}>
                {formatYuan(detailRecord.bargainPrice)}
              </strong>
            </Descriptions.Item>
            <Descriptions.Item label="累计已砍金额">
              <strong style={{ color: '#52c41a' }}>
                {formatYuan(
                  Math.max(0, detailRecord.bargainFirstPrice - detailRecord.bargainPrice),
                )}
              </strong>
            </Descriptions.Item>
            {detailActivity && (
              <Descriptions.Item label="活动底价目标">
                {formatYuan(detailActivity.bargainMinPrice)}（单刀{' '}
                {formatYuan(detailActivity.randomMinPrice)} ~{' '}
                {formatYuan(detailActivity.randomMaxPrice)}，上限 {detailActivity.bargainCount} 刀）
              </Descriptions.Item>
            )}
            <Descriptions.Item label="砍价状态">
              <Tag color={BARGAIN_STATUS_MAP[detailRecord.status]?.color}>
                {BARGAIN_STATUS_MAP[detailRecord.status]?.label || detailRecord.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="关联订单 ID">
              {detailRecord.orderId ? `#${detailRecord.orderId}` : '暂未下单'}
            </Descriptions.Item>
            <Descriptions.Item label="发起时间">
              {dayjs(detailRecord.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            <Descriptions.Item label="截止时间">
              {dayjs(detailRecord.endTime).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
