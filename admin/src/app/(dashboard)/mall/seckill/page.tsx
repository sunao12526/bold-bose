'use client';

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback } from 'react';
import {
  App,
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
  TimePicker,
} from 'antd';
import {
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';

dayjs.extend(customParseFormat);

type CommonStatus = 'ENABLE' | 'DISABLE';

interface SeckillConfigRecord {
  id: number;
  name: string;
  startTime: string; // HH:mm:ss
  endTime: string; // HH:mm:ss
  sliderPicUrls?: string[] | null;
  status: CommonStatus;
  createdAt: string;
}

interface SeckillProductItem {
  skuId: number;
  seckillPrice: number; // 分
  stock: number;
}

interface SeckillActivityRecord {
  id: number;
  spuId: number;
  name: string;
  status: CommonStatus;
  remark?: string | null;
  startTime: string;
  endTime: string;
  sort: number;
  configIds: number[];
  totalLimitCount?: number | null;
  singleLimitCount?: number | null;
  stock: number;
  totalStock: number;
  products: SeckillProductItem[];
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
  minPrice?: number;
  skus?: SkuOption[];
}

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

export default function MallSeckillPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<'activity' | 'config'>('activity');

  // 基础字典
  const [spuList, setSpuList] = useState<SpuOption[]>([]);
  const [allConfigs, setAllConfigs] = useState<SeckillConfigRecord[]>([]);

  // ==================== 秒杀时段配置状态 ====================
  const [configList, setConfigList] = useState<SeckillConfigRecord[]>([]);
  const [configTotal, setConfigTotal] = useState(0);
  const [configLoading, setConfigLoading] = useState(false);
  const [configPage, setConfigPage] = useState(1);
  const [configPageSize, setConfigPageSize] = useState(10);
  const [configFilters, setConfigFilters] = useState<{
    name?: string;
    status?: CommonStatus;
  }>({});
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<SeckillConfigRecord | null>(null);
  const [configSubmitting, setConfigSubmitting] = useState(false);
  const [configForm] = Form.useForm();

  // ==================== 秒杀活动状态 ====================
  const [activityList, setActivityList] = useState<SeckillActivityRecord[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [activityPageSize, setActivityPageSize] = useState(10);
  const [activityFilters, setActivityFilters] = useState<{
    name?: string;
    status?: CommonStatus;
    configId?: number;
  }>({});
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<SeckillActivityRecord | null>(null);
  const [activitySubmitting, setActivitySubmitting] = useState(false);
  const [selectedSpuId, setSelectedSpuId] = useState<number | undefined>(undefined);
  const [activityForm] = Form.useForm();

  // 加载商品与时段字典
  const loadDictionaries = useCallback(async () => {
    try {
      const [spuRes, cfgRes] = await Promise.all([
        axiosInstance.get('/mall/spu', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/mall/seckill/config/page', { params: { page: 1, pageSize: 100 } }),
      ]);
      const spus = Array.isArray(spuRes.data?.items)
        ? spuRes.data.items
        : Array.isArray(spuRes.data)
          ? spuRes.data
          : [];
      setSpuList(spus);
      const cfgs = Array.isArray(cfgRes.data?.items)
        ? cfgRes.data.items
        : Array.isArray(cfgRes.data)
          ? cfgRes.data
          : [];
      setAllConfigs(cfgs);
    } catch {
      // 忽略基础字典加载错误
    }
  }, []);

  useEffect(() => {
    loadDictionaries();
  }, [loadDictionaries]);

  // 查询秒杀时段分页
  const fetchConfigs = useCallback(async () => {
    setConfigLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: configPage,
        pageSize: configPageSize,
      };
      if (configFilters.name?.trim()) params.name = configFilters.name.trim();
      if (configFilters.status) params.status = configFilters.status;

      const res = await axiosInstance.get('/mall/seckill/config/page', { params });
      setConfigList(Array.isArray(res.data?.items) ? res.data.items : []);
      setConfigTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载秒杀时段失败');
    } finally {
      setConfigLoading(false);
    }
  }, [configPage, configPageSize, configFilters, message]);

  // 查询秒杀活动分页
  const fetchActivities = useCallback(async () => {
    setActivityLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: activityPage,
        pageSize: activityPageSize,
      };
      if (activityFilters.name?.trim()) params.name = activityFilters.name.trim();
      if (activityFilters.status) params.status = activityFilters.status;
      if (activityFilters.configId) params.configId = activityFilters.configId;

      const res = await axiosInstance.get('/mall/seckill/activity/page', { params });
      setActivityList(Array.isArray(res.data?.items) ? res.data.items : []);
      setActivityTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载秒杀活动失败');
    } finally {
      setActivityLoading(false);
    }
  }, [activityPage, activityPageSize, activityFilters, message]);

  useEffect(() => {
    if (activeTab === 'activity') {
      fetchActivities();
    } else {
      fetchConfigs();
    }
  }, [activeTab, fetchActivities, fetchConfigs]);

  // 打开时段配置弹窗
  const openConfigModal = (record?: SeckillConfigRecord) => {
    if (record) {
      setEditingConfig(record);
      configForm.setFieldsValue({
        name: record.name,
        timeRange: [
          dayjs(record.startTime, 'HH:mm:ss'),
          dayjs(record.endTime, 'HH:mm:ss'),
        ],
        sliderPicUrlsText: Array.isArray(record.sliderPicUrls)
          ? record.sliderPicUrls.join('\n')
          : '',
        status: record.status,
      });
    } else {
      setEditingConfig(null);
      configForm.resetFields();
      configForm.setFieldsValue({
        timeRange: [dayjs('10:00:00', 'HH:mm:ss'), dayjs('12:00:00', 'HH:mm:ss')],
        status: 'ENABLE',
      });
    }
    setConfigModalOpen(true);
  };

  // 提交时段配置
  const handleConfigSubmit = async (values: any) => {
    setConfigSubmitting(true);
    try {
      const sliderPicUrls = String(values.sliderPicUrlsText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        name: values.name.trim(),
        startTime: values.timeRange[0].format('HH:mm:ss'),
        endTime: values.timeRange[1].format('HH:mm:ss'),
        sliderPicUrls,
        status: values.status as CommonStatus,
      };
      if (editingConfig) {
        await axiosInstance.put(`/mall/seckill/config/${editingConfig.id}`, payload);
        message.success('更新秒杀时段成功');
      } else {
        await axiosInstance.post('/mall/seckill/config', payload);
        message.success('创建秒杀时段成功');
      }
      setConfigModalOpen(false);
      fetchConfigs();
      loadDictionaries();
    } catch (err: any) {
      message.error(err?.message || '保存秒杀时段失败');
    } finally {
      setConfigSubmitting(false);
    }
  };

  // 切换时段状态
  const handleToggleConfigStatus = async (record: SeckillConfigRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/mall/seckill/config/${record.id}`, {
        status: checked ? 'ENABLE' : 'DISABLE',
      });
      message.success(checked ? '已启用该时段' : '已禁用该时段');
      fetchConfigs();
      loadDictionaries();
    } catch (err: any) {
      message.error(err?.message || '更新时段状态失败');
    }
  };

  // 删除时段
  const handleDeleteConfig = async (id: number) => {
    try {
      await axiosInstance.delete(`/mall/seckill/config/${id}`);
      message.success('删除秒杀时段成功');
      fetchConfigs();
      loadDictionaries();
    } catch (err: any) {
      message.error(err?.message || '删除秒杀时段失败');
    }
  };

  // 打开秒杀活动弹窗
  const openActivityModal = (record?: SeckillActivityRecord) => {
    if (record) {
      setEditingActivity(record);
      setSelectedSpuId(record.spuId);
      activityForm.setFieldsValue({
        name: record.name,
        spuId: record.spuId,
        configIds: Array.isArray(record.configIds) ? record.configIds : [],
        timeRange: [dayjs(record.startTime), dayjs(record.endTime)],
        sort: record.sort ?? 0,
        status: record.status,
        totalLimitCount: record.totalLimitCount ?? undefined,
        singleLimitCount: record.singleLimitCount ?? undefined,
        remark: record.remark ?? '',
        products: (record.products || []).map((p) => ({
          skuId: p.skuId,
          seckillPriceYuan: Number((p.seckillPrice / 100).toFixed(2)),
          stock: p.stock,
        })),
      });
    } else {
      setEditingActivity(null);
      setSelectedSpuId(undefined);
      activityForm.resetFields();
      activityForm.setFieldsValue({
        status: 'ENABLE',
        sort: 0,
        timeRange: [dayjs().startOf('hour').add(1, 'hour'), dayjs().add(7, 'day').endOf('day')],
        products: [{ skuId: undefined, seckillPriceYuan: 9.9, stock: 50 }],
      });
    }
    setActivityModalOpen(true);
  };

  // 选择商品时自动带出其 SKU 列表
  const handleSpuChange = (spuId: number) => {
    setSelectedSpuId(spuId);
    const spu = spuList.find((s) => s.id === spuId);
    if (spu?.skus && spu.skus.length > 0) {
      activityForm.setFieldsValue({
        products: spu.skus.map((sku) => ({
          skuId: sku.id,
          seckillPriceYuan: Number((Math.max(1, Math.round(sku.price * 0.8)) / 100).toFixed(2)),
          stock: Math.min(sku.stock || 10, 50),
        })),
      });
    }
  };

  // 提交秒杀活动
  const handleActivitySubmit = async (values: any) => {
    if (!values.products || values.products.length === 0) {
      message.warning('请至少配置一个秒杀 SKU 规格');
      return;
    }
    setActivitySubmitting(true);
    try {
      const payload = {
        spuId: Number(values.spuId),
        name: values.name.trim(),
        status: values.status as CommonStatus,
        remark: values.remark?.trim() || null,
        startTime: values.timeRange[0].toISOString(),
        endTime: values.timeRange[1].toISOString(),
        sort: Number(values.sort ?? 0),
        configIds: (values.configIds || []).map((id: number) => Number(id)),
        totalLimitCount:
          values.totalLimitCount !== undefined && values.totalLimitCount !== null
            ? Number(values.totalLimitCount)
            : null,
        singleLimitCount:
          values.singleLimitCount !== undefined && values.singleLimitCount !== null
            ? Number(values.singleLimitCount)
            : null,
        products: values.products.map((p: any) => ({
          skuId: Number(p.skuId),
          seckillPrice: Math.max(1, Math.round(Number(p.seckillPriceYuan) * 100)),
          stock: Math.max(0, Number(p.stock ?? 0)),
        })),
      };

      if (editingActivity) {
        await axiosInstance.put(`/mall/seckill/activity/${editingActivity.id}`, payload);
        message.success('更新秒杀活动成功');
      } else {
        await axiosInstance.post('/mall/seckill/activity', payload);
        message.success('创建秒杀活动成功');
      }
      setActivityModalOpen(false);
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '保存秒杀活动失败');
    } finally {
      setActivitySubmitting(false);
    }
  };

  // 关闭秒杀活动
  const handleCloseActivity = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/seckill/activity/${id}/close`);
      message.success('已关闭该秒杀活动');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '关闭活动失败');
    }
  };

  // 重新开启秒杀活动
  const handleEnableActivity = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/seckill/activity/${id}`, { status: 'ENABLE' });
      message.success('已开启该秒杀活动');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '开启活动失败');
    }
  };

  // 删除秒杀活动
  const handleDeleteActivity = async (id: number) => {
    try {
      await axiosInstance.delete(`/mall/seckill/activity/${id}`);
      message.success('删除秒杀活动成功');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '删除活动失败');
    }
  };

  const getSpuName = (spuId: number) => {
    const spu = spuList.find((s) => s.id === spuId);
    return spu ? `${spu.name} (#${spuId})` : `商品 #${spuId}`;
  };

  const getConfigName = (configId: number) => {
    const cfg = allConfigs.find((c) => c.id === configId);
    return cfg ? `${cfg.name} (${cfg.startTime}-${cfg.endTime})` : `时段 #${configId}`;
  };

  const selectedSpu = spuList.find((s) => s.id === selectedSpuId);
  const availableSkus = selectedSpu?.skus || [];

  const activityColumns: ColumnsType<SeckillActivityRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '秒杀活动名称',
      key: 'name',
      width: 210,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, color: '#1677ff' }}>{record.name}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>{getSpuName(record.spuId)}</div>
        </div>
      ),
    },
    {
      title: '参与时段',
      dataIndex: 'configIds',
      width: 210,
      render: (ids: number[]) => (
        <Space size={[4, 4]} wrap>
          {Array.isArray(ids) && ids.length > 0
            ? ids.map((cid) => (
                <Tag color="blue" key={cid}>
                  {getConfigName(cid)}
                </Tag>
              ))
            : '-'}
        </Space>
      ),
    },
    {
      title: '秒杀价 / SKU数',
      key: 'price',
      width: 150,
      render: (_, record) => {
        const products = Array.isArray(record.products) ? record.products : [];
        if (products.length === 0) return '-';
        const prices = products.map((p) => p.seckillPrice);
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
      title: '秒杀库存',
      key: 'stock',
      width: 150,
      render: (_, record) => {
        const percent =
          record.totalStock > 0
            ? Math.round((record.stock / record.totalStock) * 100)
            : 0;
        return (
          <div>
            <Progress percent={percent} size="small" />
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              剩余 {record.stock} / 总 {record.totalStock}
            </div>
          </div>
        );
      },
    },
    {
      title: '限购策略',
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
      width: 220,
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
          {record.status === 'ENABLE' ? (
            <Popconfirm
              title="确定关闭该秒杀活动吗？"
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
          <Popconfirm
            title="确定删除该秒杀活动吗？"
            onConfirm={() => handleDeleteActivity(record.id)}
            okText="确定"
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

  const configColumns: ColumnsType<SeckillConfigRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '时段名称',
      dataIndex: 'name',
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: '每日秒杀时段',
      key: 'period',
      width: 200,
      render: (_, record) => (
        <Tag color="geekblue" icon={<ClockCircleOutlined />}>
          {record.startTime} ~ {record.endTime}
        </Tag>
      ),
    },
    {
      title: '轮播图数量',
      dataIndex: 'sliderPicUrls',
      width: 120,
      render: (urls?: string[] | null) =>
        `${Array.isArray(urls) ? urls.length : 0} 张`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (status: CommonStatus, record) => (
        <Switch
          checked={status === 'ENABLE'}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={(checked) => handleToggleConfigStatus(record, checked)}
        />
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openConfigModal(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该秒杀时段吗？"
            onConfirm={() => handleDeleteConfig(record.id)}
            okText="确定"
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
            <ThunderboltOutlined style={{ marginRight: 8, color: '#fa541c' }} />
            限时秒杀管理
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            配置每日限时秒杀场次时段，管理秒杀商品活动、SKU 秒杀价、库存与限购规则。
          </p>
        </div>
        {activeTab === 'activity' ? (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openActivityModal()}
          >
            新建秒杀活动
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openConfigModal()}
          >
            新建秒杀时段
          </Button>
        )}
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'activity' | 'config')}
          items={[
            {
              key: 'activity',
              label: (
                <span>
                  <ThunderboltOutlined /> 秒杀活动列表
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索活动名称"
                      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ width: 200 }}
                      allowClear
                      value={activityFilters.name}
                      onChange={(e) => {
                        setActivityPage(1);
                        setActivityFilters((p) => ({ ...p, name: e.target.value }));
                      }}
                    />
                    <Select
                      placeholder="按秒杀时段筛选"
                      style={{ width: 220 }}
                      allowClear
                      value={activityFilters.configId}
                      onChange={(val) => {
                        setActivityPage(1);
                        setActivityFilters((p) => ({ ...p, configId: val }));
                      }}
                      options={allConfigs.map((c) => ({
                        label: `${c.name} (${c.startTime}-${c.endTime})`,
                        value: c.id,
                      }))}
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
                    scroll={{ x: 1320 }}
                    pagination={{
                      current: activityPage,
                      pageSize: activityPageSize,
                      total: activityTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 个秒杀活动`,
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
              key: 'config',
              label: (
                <span>
                  <ClockCircleOutlined /> 秒杀时段配置
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索时段名称"
                      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ width: 200 }}
                      allowClear
                      value={configFilters.name}
                      onChange={(e) => {
                        setConfigPage(1);
                        setConfigFilters((p) => ({ ...p, name: e.target.value }));
                      }}
                    />
                    <Select
                      placeholder="状态筛选"
                      style={{ width: 130 }}
                      allowClear
                      value={configFilters.status}
                      onChange={(val) => {
                        setConfigPage(1);
                        setConfigFilters((p) => ({ ...p, status: val }));
                      }}
                      options={[
                        { label: '启用', value: 'ENABLE' },
                        { label: '停用', value: 'DISABLE' },
                      ]}
                    />
                    <Button icon={<ReloadOutlined />} onClick={fetchConfigs}>
                      刷新
                    </Button>
                  </Space>

                  <Table
                    rowKey="id"
                    loading={configLoading}
                    columns={configColumns}
                    dataSource={configList}
                    pagination={{
                      current: configPage,
                      pageSize: configPageSize,
                      total: configTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 个秒杀时段`,
                      onChange: (p, ps) => {
                        setConfigPage(p);
                        setConfigPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* 秒杀时段弹窗 */}
      <Modal
        forceRender
        title={editingConfig ? '编辑秒杀时段' : '新建秒杀时段'}
        open={configModalOpen}
        onCancel={() => setConfigModalOpen(false)}
        onOk={() => configForm.submit()}
        confirmLoading={configSubmitting}
        width={520}
      >
        <Form form={configForm} layout="vertical" onFinish={handleConfigSubmit}>
          <Form.Item
            name="name"
            label="时段名称"
            rules={[
              { required: true, message: '请输入时段名称' },
              { max: 100, message: '最多 100 个字符' },
            ]}
          >
            <Input placeholder="如：早间 10 点秒杀场" />
          </Form.Item>
          <Form.Item
            name="timeRange"
            label="开始与结束时间"
            rules={[{ required: true, message: '请选择开始与结束时间' }]}
          >
            <TimePicker.RangePicker format="HH:mm:ss" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="sliderPicUrlsText"
            label="轮播图链接（每行一条 URL，可选）"
          >
            <Input.TextArea
              rows={3}
              placeholder="https://example.com/banner1.jpg&#10;https://example.com/banner2.jpg"
            />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Radio.Group buttonStyle="solid">
              <Radio.Button value="ENABLE">启用</Radio.Button>
              <Radio.Button value="DISABLE">停用</Radio.Button>
            </Radio.Group>
          </Form.Item>
        </Form>
      </Modal>

      {/* 秒杀活动弹窗 */}
      <Modal
        forceRender
        title={editingActivity ? '编辑秒杀活动' : '新建秒杀活动'}
        open={activityModalOpen}
        onCancel={() => setActivityModalOpen(false)}
        onOk={() => activityForm.submit()}
        confirmLoading={activitySubmitting}
        width={760}
      >
        <Form form={activityForm} layout="vertical" onFinish={handleActivitySubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="活动名称"
                rules={[
                  { required: true, message: '请输入活动名称' },
                  { max: 128, message: '最多 128 个字符' },
                ]}
              >
                <Input placeholder="如：周末爆款限时秒杀" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="spuId"
                label="关联商品 (SPU)"
                rules={[{ required: true, message: '请选择参与秒杀的商品' }]}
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

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="configIds"
                label="参与秒杀时段"
                rules={[{ required: true, message: '请至少选择一个秒杀时段' }]}
              >
                <Select
                  mode="multiple"
                  placeholder="可多选秒杀时段"
                  options={allConfigs.map((c) => ({
                    label: `${c.name} (${c.startTime}-${c.endTime})${c.status === 'DISABLE' ? ' [停用]' : ''}`,
                    value: c.id,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="timeRange"
                label="活动起止时间"
                rules={[{ required: true, message: '请选择活动时间范围' }]}
              >
                <DatePicker.RangePicker showTime style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="totalLimitCount" label="每人总限购">
                <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="不限" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="singleLimitCount" label="单次限购">
                <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="不限" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="sort" label="排序">
                <InputNumber min={0} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="status" label="状态">
                <Radio.Group buttonStyle="solid">
                  <Radio.Button value="ENABLE">开启</Radio.Button>
                  <Radio.Button value="DISABLE">关闭</Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="remark" label="活动备注">
            <Input placeholder="可选备注信息（最多 500 字）" maxLength={500} />
          </Form.Item>

          <Divider orientation="left" style={{ marginTop: 8 }}>
            SKU 秒杀价格与库存配置（元自动转分提交）
          </Divider>

          <Form.List name="products">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Row gutter={12} key={key} align="middle" style={{ marginBottom: 8 }}>
                    <Col span={11}>
                      <Form.Item
                        {...restField}
                        name={[name, 'skuId']}
                        label={name === 0 ? '商品 SKU' : undefined}
                        rules={[{ required: true, message: '请选择或填写 SKU ID' }]}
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
                    <Col span={6}>
                      <Form.Item
                        {...restField}
                        name={[name, 'seckillPriceYuan']}
                        label={name === 0 ? '秒杀价 (元)' : undefined}
                        rules={[{ required: true, message: '请输入秒杀价' }]}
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
                    <Col span={5}>
                      <Form.Item
                        {...restField}
                        name={[name, 'stock']}
                        label={name === 0 ? '秒杀库存' : undefined}
                        rules={[{ required: true, message: '请输入库存' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber min={0} precision={0} style={{ width: '100%' }} />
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
                  onClick={() => add({ skuId: undefined, seckillPriceYuan: 9.9, stock: 20 })}
                  block
                  icon={<PlusOutlined />}
                  style={{ marginTop: 8 }}
                >
                  添加秒杀 SKU 规格
                </Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
