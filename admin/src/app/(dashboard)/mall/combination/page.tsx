'use client';

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback } from 'react';
import {
  App,
  Avatar,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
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
  Switch,
  Table,
  Tabs,
  Tag,
} from 'antd';
import {
  EditOutlined,
  HistoryOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

type CommonStatus = 'ENABLE' | 'DISABLE';

interface CombinationProductItem {
  skuId: number;
  combinationPrice: number; // 分
}

interface CombinationActivityRecord {
  id: number;
  name: string;
  spuId: number;
  totalLimitCount?: number | null;
  singleLimitCount?: number | null;
  startTime: string;
  endTime: string;
  userSize: number;
  limitDuration: number; // 小时
  virtualGroup: boolean;
  status: CommonStatus;
  products: CombinationProductItem[];
  createdAt: string;
}

interface CombinationRecordItem {
  id: number;
  activityId: number;
  spuId: number;
  skuId: number;
  count: number;
  userId: number;
  nickname?: string | null;
  avatar?: string | null;
  headId: number; // 0=团长
  status: number; // 0=进行中, 1=拼团成功, 2=拼团失败
  orderId?: number | null;
  combinationPrice: number; // 分
  userSize: number;
  userCount: number;
  virtualGroup: boolean;
  expireTime: string;
  startTime: string;
  endTime?: string | null;
  createdAt: string;
}

interface SkuOption {
  id: number;
  price: number;
  properties?: Array<{ propertyName?: string; valueName?: string }>;
}

interface SpuOption {
  id: number;
  name: string;
  skus?: SkuOption[];
}

const RECORD_STATUS_MAP: Record<number, { label: string; color: string }> = {
  0: { label: '拼团中', color: 'processing' },
  1: { label: '拼团成功', color: 'success' },
  2: { label: '拼团失败', color: 'error' },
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

export default function MallCombinationPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<'activity' | 'record'>('activity');

  const [spuList, setSpuList] = useState<SpuOption[]>([]);
  const [activityOptions, setActivityOptions] = useState<CombinationActivityRecord[]>([]);

  // ==================== 拼团活动状态 ====================
  const [activityList, setActivityList] = useState<CombinationActivityRecord[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [activityPageSize, setActivityPageSize] = useState(10);
  const [activityFilters, setActivityFilters] = useState<{
    name?: string;
    status?: CommonStatus;
  }>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<CombinationActivityRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSpuId, setSelectedSpuId] = useState<number | undefined>(undefined);
  const [form] = Form.useForm();

  // ==================== 拼团记录状态 ====================
  const [recordList, setRecordList] = useState<CombinationRecordItem[]>([]);
  const [recordTotal, setRecordTotal] = useState(0);
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordPage, setRecordPage] = useState(1);
  const [recordPageSize, setRecordPageSize] = useState(10);
  const [recordFilters, setRecordFilters] = useState<{
    activityId?: number;
    status?: number;
  }>({});

  const loadDictionaries = useCallback(async () => {
    try {
      const [spuRes, actRes] = await Promise.all([
        axiosInstance.get('/mall/spu', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/mall/combination/activity/page', { params: { page: 1, pageSize: 100 } }),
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

      const res = await axiosInstance.get('/mall/combination/activity/page', { params });
      setActivityList(Array.isArray(res.data?.items) ? res.data.items : []);
      setActivityTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载拼团活动失败');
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

      const res = await axiosInstance.get('/mall/combination/record/page', { params });
      setRecordList(Array.isArray(res.data?.items) ? res.data.items : []);
      setRecordTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载拼团记录失败');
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

  const openActivityModal = (record?: CombinationActivityRecord) => {
    if (record) {
      setEditingActivity(record);
      setSelectedSpuId(record.spuId);
      form.setFieldsValue({
        name: record.name,
        spuId: record.spuId,
        timeRange: [dayjs(record.startTime), dayjs(record.endTime)],
        userSize: record.userSize,
        limitDuration: record.limitDuration,
        virtualGroup: record.virtualGroup,
        totalLimitCount: record.totalLimitCount ?? undefined,
        singleLimitCount: record.singleLimitCount ?? undefined,
        status: record.status,
        products: (record.products || []).map((p) => ({
          skuId: p.skuId,
          combinationPriceYuan: Number((p.combinationPrice / 100).toFixed(2)),
        })),
      });
    } else {
      setEditingActivity(null);
      setSelectedSpuId(undefined);
      form.resetFields();
      form.setFieldsValue({
        userSize: 2,
        limitDuration: 24,
        virtualGroup: false,
        status: 'ENABLE',
        timeRange: [dayjs().startOf('hour'), dayjs().add(14, 'day').endOf('day')],
        products: [{ skuId: undefined, combinationPriceYuan: 19.9 }],
      });
    }
    setModalOpen(true);
  };

  const handleSpuChange = (spuId: number) => {
    setSelectedSpuId(spuId);
    const spu = spuList.find((s) => s.id === spuId);
    if (spu?.skus && spu.skus.length > 0) {
      form.setFieldsValue({
        products: spu.skus.map((sku) => ({
          skuId: sku.id,
          combinationPriceYuan: Number(
            (Math.max(1, Math.round(sku.price * 0.85)) / 100).toFixed(2),
          ),
        })),
      });
    }
  };

  const handleSubmit = async (values: any) => {
    if (!values.products || values.products.length === 0) {
      message.warning('请至少配置一个拼团 SKU 规格');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: values.name.trim(),
        spuId: Number(values.spuId),
        totalLimitCount:
          values.totalLimitCount !== undefined && values.totalLimitCount !== null
            ? Number(values.totalLimitCount)
            : null,
        singleLimitCount:
          values.singleLimitCount !== undefined && values.singleLimitCount !== null
            ? Number(values.singleLimitCount)
            : null,
        startTime: values.timeRange[0].toISOString(),
        endTime: values.timeRange[1].toISOString(),
        userSize: Number(values.userSize ?? 2),
        limitDuration: Number(values.limitDuration ?? 24),
        virtualGroup: Boolean(values.virtualGroup),
        status: values.status as CommonStatus,
        products: values.products.map((p: any) => ({
          skuId: Number(p.skuId),
          combinationPrice: Math.max(1, Math.round(Number(p.combinationPriceYuan) * 100)),
        })),
      };

      if (editingActivity) {
        await axiosInstance.put(`/mall/combination/activity/${editingActivity.id}`, payload);
        message.success('更新拼团活动成功');
      } else {
        await axiosInstance.post('/mall/combination/activity', payload);
        message.success('创建拼团活动成功');
      }
      setModalOpen(false);
      fetchActivities();
      loadDictionaries();
    } catch (err: any) {
      message.error(err?.message || '保存拼团活动失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseActivity = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/combination/activity/${id}/close`);
      message.success('拼团活动已关闭');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '关闭拼团活动失败');
    }
  };

  const handleEnableActivity = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/combination/activity/${id}`, { status: 'ENABLE' });
      message.success('拼团活动已开启');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '开启拼团活动失败');
    }
  };

  const getSpuName = (spuId: number) => {
    const spu = spuList.find((s) => s.id === spuId);
    return spu ? `${spu.name} (#${spuId})` : `商品 #${spuId}`;
  };

  const getActivityName = (activityId: number) => {
    const act = activityOptions.find((a) => a.id === activityId);
    return act ? `${act.name} (#${activityId})` : `活动 #${activityId}`;
  };

  const selectedSpu = spuList.find((s) => s.id === selectedSpuId);
  const availableSkus = selectedSpu?.skus || [];

  const activityColumns: ColumnsType<CombinationActivityRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '拼团活动 / 商品',
      key: 'name',
      width: 220,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, color: '#1677ff' }}>{record.name}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>{getSpuName(record.spuId)}</div>
        </div>
      ),
    },
    {
      title: '拼团价 / 规格',
      key: 'price',
      width: 155,
      render: (_, record) => {
        const products = Array.isArray(record.products) ? record.products : [];
        if (products.length === 0) return '-';
        const prices = products.map((p) => p.combinationPrice);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return (
          <div>
            <div style={{ color: '#cf1322', fontWeight: 600 }}>
              {min === max ? formatYuan(min) : `${formatYuan(min)} ~ ${formatYuan(max)}`}
            </div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>共 {products.length} 个 SKU</div>
          </div>
        );
      },
    },
    {
      title: '成团规则',
      key: 'rule',
      width: 170,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <span>
            <Tag color="blue">{record.userSize} 人团</Tag>
            <Tag color="cyan">{record.limitDuration} 小时有效</Tag>
          </span>
          {record.virtualGroup && <Tag color="purple">支持虚拟成团</Tag>}
        </Space>
      ),
    },
    {
      title: '限购配置',
      key: 'limit',
      width: 130,
      render: (_, record) => (
        <div style={{ fontSize: 12 }}>
          <div>总限购：{record.totalLimitCount ?? '不限'}</div>
          <div>单次限购：{record.singleLimitCount ?? '不限'}</div>
        </div>
      ),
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
              title="确定关闭该拼团活动吗？"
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

  const recordColumns: ColumnsType<CombinationRecordItem> = [
    { title: '记录 ID', dataIndex: 'id', width: 85 },
    {
      title: '拼团成员',
      key: 'member',
      width: 190,
      render: (_, record) => (
        <Space>
          <Avatar src={record.avatar || undefined} icon={<UserOutlined />} />
          <div>
            <div style={{ fontWeight: 500 }}>
              {record.nickname || `用户 #${record.userId}`}
              {record.headId === 0 ? (
                <Tag color="gold" style={{ marginLeft: 6 }}>
                  团长
                </Tag>
              ) : (
                <Tag style={{ marginLeft: 6 }}>参团 #{record.headId}</Tag>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>用户 ID: {record.userId}</div>
          </div>
        </Space>
      ),
    },
    {
      title: '拼团活动 / 商品',
      key: 'activity',
      width: 220,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{getActivityName(record.activityId)}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>
            SPU #{record.spuId} · SKU #{record.skuId} × {record.count}
          </div>
        </div>
      ),
    },
    {
      title: '拼团价',
      dataIndex: 'combinationPrice',
      width: 110,
      render: (cents: number) => (
        <span style={{ color: '#cf1322', fontWeight: 600 }}>{formatYuan(cents)}</span>
      ),
    },
    {
      title: '成团进度',
      key: 'progress',
      width: 150,
      render: (_, record) => {
        const pct =
          record.userSize > 0
            ? Math.min(100, Math.round((record.userCount / record.userSize) * 100))
            : 0;
        return (
          <div>
            <Progress percent={pct} size="small" />
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              已参团 {record.userCount} / {record.userSize} 人
              {record.virtualGroup ? ' (虚拟团)' : ''}
            </div>
          </div>
        );
      },
    },
    {
      title: '拼团状态',
      dataIndex: 'status',
      width: 105,
      render: (status: number) => {
        const meta = RECORD_STATUS_MAP[status] || { label: `状态 ${status}`, color: 'default' };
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
      title: '开团 / 过期 / 成团时间',
      key: 'times',
      width: 195,
      render: (_, record) => (
        <div style={{ fontSize: 12 }}>
          <div>开团：{dayjs(record.startTime).format('MM-DD HH:mm:ss')}</div>
          <div>过期：{dayjs(record.expireTime).format('MM-DD HH:mm:ss')}</div>
          {record.endTime && (
            <div style={{ color: '#52c41a' }}>
              完成：{dayjs(record.endTime).format('MM-DD HH:mm:ss')}
            </div>
          )}
        </div>
      ),
    },
  ];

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
            <TeamOutlined style={{ marginRight: 8, color: '#722ed1' }} />
            拼团活动管理
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            配置多人成团营销活动、成团人数与有效时长，实时追踪用户开团与参团成团记录。
          </p>
        </div>
        {activeTab === 'activity' && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openActivityModal()}
          >
            新建拼团活动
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
                  <TeamOutlined /> 拼团活动配置
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索拼团活动名称"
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
                    scroll={{ x: 1220 }}
                    pagination={{
                      current: activityPage,
                      pageSize: activityPageSize,
                      total: activityTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 个拼团活动`,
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
                  <HistoryOutlined /> 拼团记录查询
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Select
                      placeholder="按拼团活动筛选"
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
                      placeholder="拼团状态"
                      style={{ width: 140 }}
                      allowClear
                      value={recordFilters.status}
                      onChange={(val) => {
                        setRecordPage(1);
                        setRecordFilters((p) => ({ ...p, status: val }));
                      }}
                      options={[
                        { label: '拼团中', value: 0 },
                        { label: '拼团成功', value: 1 },
                        { label: '拼团失败', value: 2 },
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
                    scroll={{ x: 1240 }}
                    pagination={{
                      current: recordPage,
                      pageSize: recordPageSize,
                      total: recordTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 条拼团记录`,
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

      {/* 新建/编辑拼团活动弹窗 */}
      <Modal
        forceRender
        title={editingActivity ? '编辑拼团活动' : '新建拼团活动'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={740}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="拼团活动名称"
                rules={[
                  { required: true, message: '请输入活动名称' },
                  { max: 128, message: '最多 128 个字符' },
                ]}
              >
                <Input placeholder="如：两人同行超值拼团" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="spuId"
                label="关联商品 (SPU)"
                rules={[{ required: true, message: '请选择参与拼团的商品' }]}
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
          </Row>

          <Form.Item
            name="timeRange"
            label="活动有效时间"
            rules={[{ required: true, message: '请选择活动时间范围' }]}
          >
            <DatePicker.RangePicker showTime style={{ width: '100%' }} />
          </Form.Item>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="userSize"
                label="成团人数 (2~50)"
                rules={[{ required: true, message: '请输入成团人数' }]}
              >
                <InputNumber min={2} max={50} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="limitDuration"
                label="成团有效期 (小时)"
                rules={[{ required: true, message: '请输入有效期' }]}
              >
                <InputNumber min={1} max={720} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="virtualGroup"
                label="虚拟成团"
                valuePropName="checked"
                tooltip="开启后，到期未满员时系统可自动补足成团"
              >
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="totalLimitCount" label="每人总限购件数">
                <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="不限" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="singleLimitCount" label="单次限购件数">
                <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="不限" />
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

          <Divider orientation="left" style={{ marginTop: 8 }}>
            SKU 拼团价格配置（元自动转分提交）
          </Divider>

          <Form.List name="products">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Row gutter={12} key={key} align="middle" style={{ marginBottom: 8 }}>
                    <Col span={14}>
                      <Form.Item
                        {...restField}
                        name={[name, 'skuId']}
                        label={name === 0 ? '商品 SKU' : undefined}
                        rules={[{ required: true, message: '请选择或输入 SKU ID' }]}
                        style={{ marginBottom: 0 }}
                      >
                        {availableSkus.length > 0 ? (
                          <Select
                            placeholder="选择 SKU 规格"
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
                            placeholder="输入 SKU ID"
                          />
                        )}
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item
                        {...restField}
                        name={[name, 'combinationPriceYuan']}
                        label={name === 0 ? '拼团价 (元)' : undefined}
                        rules={[{ required: true, message: '请输入拼团价' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber
                          min={0.01}
                          precision={2}
                          prefix="¥"
                          style={{ width: '100%' }}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={2} style={{ textAlign: 'center', paddingTop: name === 0 ? 28 : 0 }}>
                      {fields.length > 1 && (
                        <MinusCircleOutlined
                          style={{ color: '#ff4d4f', fontSize: 18, cursor: 'pointer' }}
                          onClick={() => remove(name)}
                        />
                      )}
                    </Col>
                  </Row>
                ))}
                <Button
                  type="dashed"
                  onClick={() => add({ skuId: undefined, combinationPriceYuan: 19.9 })}
                  block
                  icon={<PlusOutlined />}
                  style={{ marginTop: 8 }}
                >
                  添加拼团 SKU 规格
                </Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
