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
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Radio,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FireOutlined,
  GiftOutlined,
  MinusCircleOutlined,
  PercentageOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

type CommonStatus = 'ENABLE' | 'DISABLE';
type PromoActivityType = 'REWARD' | 'DISCOUNT' | 'POINT';

interface RewardDiscountRule {
  limitPrice?: number; // 满多少（分）
  discountPrice?: number; // 减多少（分）
  discountPercent?: number; // 折扣比例（1-99，如 85 表示 8.5 折）
}

interface PointRule {
  skuId?: number;
  point: number; // 所需积分
  price?: number; // 附加金额（分）
  count?: number; // 限兑数量
}

interface PromoActivityRecord {
  id: number;
  type: PromoActivityType;
  name: string;
  status: CommonStatus;
  startTime: string;
  endTime: string;
  remark?: string | null;
  spuId?: number | null;
  stock?: number | null;
  totalStock?: number | null;
  rules: Array<RewardDiscountRule & Partial<PointRule>>;
  createdAt: string;
  updatedAt: string;
}

interface SpuOption {
  id: number;
  name: string;
  skus?: Array<{
    id: number;
    price: number;
    properties?: Array<{ propertyName?: string; valueName?: string }>;
  }>;
}

const TYPE_META: Record<PromoActivityType, { label: string; color: string }> = {
  REWARD: { label: '满减送', color: 'volcano' },
  DISCOUNT: { label: '限时折扣', color: 'blue' },
  POINT: { label: '积分商城', color: 'gold' },
};

const formatYuan = (cents?: number | null) => `¥${((cents ?? 0) / 100).toFixed(2)}`;

const renderRuleTags = (record: PromoActivityRecord) => {
  const rules = Array.isArray(record.rules) ? record.rules : [];
  if (rules.length === 0) return <Tag>未配置规则</Tag>;

  if (record.type === 'POINT') {
    return (
      <Space size={[4, 4]} wrap>
        {rules.map((r, i) => (
          <Tag color="gold" key={i}>
            {r.skuId ? `SKU #${r.skuId}: ` : ''}
            {r.point ?? 0} 积分
            {r.price && r.price > 0 ? ` + ${formatYuan(r.price)}` : ''}
            {r.count ? ` (限兑${r.count})` : ''}
          </Tag>
        ))}
      </Space>
    );
  }

  return (
    <Space size={[4, 4]} wrap>
      {rules.map((r, i) => {
        const threshold =
          r.limitPrice && r.limitPrice > 0 ? `满 ${formatYuan(r.limitPrice)}` : '无门槛';
        const benefit =
          r.discountPrice && r.discountPrice > 0
            ? `减 ${formatYuan(r.discountPrice)}`
            : r.discountPercent && r.discountPercent > 0 && r.discountPercent < 100
              ? `打 ${(r.discountPercent / 10).toFixed(1)} 折`
              : '优惠配置';
        return (
          <Tag color={record.type === 'REWARD' ? 'volcano' : 'blue'} key={i}>
            {threshold} {benefit}
          </Tag>
        );
      })}
    </Space>
  );
};

export default function MallPromotionActivityPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<PromoActivityType>('REWARD');

  const [spuList, setSpuList] = useState<SpuOption[]>([]);
  const [list, setList] = useState<PromoActivityRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filters, setFilters] = useState<{ name?: string; status?: CommonStatus }>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PromoActivityRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formType, setFormType] = useState<PromoActivityType>('REWARD');
  const [selectedSpuId, setSelectedSpuId] = useState<number | undefined>(undefined);
  const [form] = Form.useForm();

  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [detailRecord, setDetailRecord] = useState<PromoActivityRecord | null>(null);

  useEffect(() => {
    axiosInstance
      .get('/mall/spu', { params: { page: 1, pageSize: 100 } })
      .then((res) => {
        setSpuList(Array.isArray(res.data?.items) ? res.data.items : []);
      })
      .catch(() => {});
  }, []);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = {
        page,
        pageSize,
        type: activeTab,
      };
      if (filters.name?.trim()) params.name = filters.name.trim();
      if (filters.status) params.status = filters.status;

      const res = await axiosInstance.get('/mall/promotion/activity/page', { params });
      setList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载营销活动失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, activeTab, filters, message]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const openModal = (record?: PromoActivityRecord) => {
    const targetType = record ? record.type : activeTab;
    setFormType(targetType);

    if (record) {
      setEditing(record);
      setSelectedSpuId(record.spuId ?? undefined);
      const rawRules = Array.isArray(record.rules) ? record.rules : [];

      if (targetType === 'POINT') {
        form.setFieldsValue({
          type: record.type,
          name: record.name,
          status: record.status,
          timeRange: [dayjs(record.startTime), dayjs(record.endTime)],
          spuId: record.spuId ?? undefined,
          stock: record.stock ?? undefined,
          remark: record.remark ?? '',
          pointRules:
            rawRules.length > 0
              ? rawRules.map((r) => ({
                  skuId: r.skuId,
                  point: r.point ?? 100,
                  priceYuan: Number(((r.price ?? 0) / 100).toFixed(2)),
                  count: r.count ?? 1,
                }))
              : [{ skuId: undefined, point: 100, priceYuan: 0, count: 1 }],
        });
      } else {
        form.setFieldsValue({
          type: record.type,
          name: record.name,
          status: record.status,
          timeRange: [dayjs(record.startTime), dayjs(record.endTime)],
          spuId: record.spuId ?? undefined,
          stock: record.stock ?? undefined,
          remark: record.remark ?? '',
          discountRules:
            rawRules.length > 0
              ? rawRules.map((r) => ({
                  limitPriceYuan: Number(((r.limitPrice ?? 0) / 100).toFixed(2)),
                  benefitType:
                    r.discountPercent && r.discountPercent > 0 && r.discountPercent < 100
                      ? 'PERCENT'
                      : 'AMOUNT',
                  discountPriceYuan:
                    r.discountPrice !== undefined
                      ? Number((r.discountPrice / 100).toFixed(2))
                      : undefined,
                  discountPercent: r.discountPercent ?? undefined,
                }))
              : [
                  {
                    limitPriceYuan: targetType === 'REWARD' ? 100 : 0,
                    benefitType: targetType === 'REWARD' ? 'AMOUNT' : 'PERCENT',
                    discountPriceYuan: targetType === 'REWARD' ? 20 : undefined,
                    discountPercent: targetType === 'DISCOUNT' ? 85 : undefined,
                  },
                ],
        });
      }
    } else {
      setEditing(null);
      setSelectedSpuId(undefined);
      form.resetFields();
      form.setFieldsValue({
        type: targetType,
        status: 'ENABLE',
        timeRange: [dayjs().startOf('hour'), dayjs().add(30, 'day').endOf('day')],
        stock: targetType === 'POINT' ? 100 : undefined,
        discountRules: [
          {
            limitPriceYuan: targetType === 'REWARD' ? 100 : 0,
            benefitType: targetType === 'REWARD' ? 'AMOUNT' : 'PERCENT',
            discountPriceYuan: targetType === 'REWARD' ? 20 : undefined,
            discountPercent: targetType === 'DISCOUNT' ? 85 : undefined,
          },
        ],
        pointRules: [{ skuId: undefined, point: 500, priceYuan: 0, count: 1 }],
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    const type: PromoActivityType = values.type || activeTab;
    let rules: any[] = [];

    if (type === 'POINT') {
      const pointRules = values.pointRules || [];
      rules = pointRules.map((r: any) => ({
        ...(r.skuId ? { skuId: Number(r.skuId) } : {}),
        point: Number(r.point ?? 0),
        price: Math.max(0, Math.round(Number(r.priceYuan ?? 0) * 100)),
        ...(r.count ? { count: Number(r.count) } : {}),
      }));
    } else {
      const discountRules = values.discountRules || [];
      rules = discountRules.map((r: any) => {
        const item: RewardDiscountRule = {
          limitPrice: Math.max(0, Math.round(Number(r.limitPriceYuan ?? 0) * 100)),
        };
        if (r.benefitType === 'PERCENT') {
          item.discountPercent = Number(r.discountPercent ?? 90);
        } else {
          item.discountPrice = Math.max(1, Math.round(Number(r.discountPriceYuan ?? 0) * 100));
        }
        return item;
      });
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        name: values.name.trim(),
        status: values.status as CommonStatus,
        startTime: values.timeRange[0].toISOString(),
        endTime: values.timeRange[1].toISOString(),
        remark: values.remark?.trim() || null,
        spuId: values.spuId !== undefined && values.spuId !== null ? Number(values.spuId) : null,
        stock: values.stock !== undefined && values.stock !== null ? Number(values.stock) : null,
        rules,
      };

      if (editing) {
        await axiosInstance.put(`/mall/promotion/activity/${editing.id}`, payload);
        message.success('更新营销活动成功');
      } else {
        await axiosInstance.post('/mall/promotion/activity', payload);
        message.success('创建营销活动成功');
      }
      setModalOpen(false);
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '保存营销活动失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/promotion/activity/${id}/close`);
      message.success('营销活动已关闭');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '关闭活动失败');
    }
  };

  const handleEnable = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/promotion/activity/${id}`, { status: 'ENABLE' });
      message.success('营销活动已开启');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '开启活动失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/mall/promotion/activity/${id}`);
      message.success('删除营销活动成功');
      fetchActivities();
    } catch (err: any) {
      message.error(err?.message || '删除活动失败');
    }
  };

  const getSpuName = (spuId?: number | null) => {
    if (!spuId) return '全场通用 / 不限商品';
    const spu = spuList.find((s) => s.id === spuId);
    return spu ? `${spu.name} (#${spuId})` : `商品 #${spuId}`;
  };

  const selectedSpu = spuList.find((s) => s.id === selectedSpuId);
  const availableSkus = selectedSpu?.skus || [];

  const columns: ColumnsType<PromoActivityRecord> = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    {
      title: '活动名称',
      key: 'name',
      width: 210,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, color: '#1677ff' }}>{record.name}</div>
          {record.remark && (
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.remark}</div>
          )}
        </div>
      ),
    },
    {
      title: '活动类型',
      dataIndex: 'type',
      width: 105,
      render: (t: PromoActivityType) => (
        <Tag color={TYPE_META[t]?.color}>{TYPE_META[t]?.label || t}</Tag>
      ),
    },
    {
      title: '适用商品 / 库存',
      key: 'spu',
      width: 185,
      render: (_, record) => (
        <div style={{ fontSize: 12 }}>
          <div>{getSpuName(record.spuId)}</div>
          {record.stock !== undefined && record.stock !== null && (
            <div style={{ color: '#8c8c8c' }}>
              库存：{record.stock} / {record.totalStock ?? record.stock}
            </div>
          )}
        </div>
      ),
    },
    {
      title: '优惠 / 兑换规则',
      key: 'rules',
      render: (_, record) => renderRuleTags(record),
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
          {status === 'ENABLE' ? '进行中' : '已关闭'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      fixed: 'right',
      render: (_, record) => (
        <Space>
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
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openModal(record)}
          >
            编辑
          </Button>
          {record.status === 'ENABLE' ? (
            <Popconfirm
              title="确定关闭该营销活动吗？"
              onConfirm={() => handleClose(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" danger icon={<StopOutlined />}>
                关闭
              </Button>
            </Popconfirm>
          ) : (
            <Button type="link" size="small" onClick={() => handleEnable(record.id)}>
              开启
            </Button>
          )}
          <Popconfirm
            title="确定删除该营销活动吗？"
            onConfirm={() => handleDelete(record.id)}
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

  const renderTableSection = () => (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          placeholder={`搜索${TYPE_META[activeTab].label}活动名称`}
          prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          style={{ width: 220 }}
          allowClear
          value={filters.name}
          onChange={(e) => {
            setPage(1);
            setFilters((p) => ({ ...p, name: e.target.value }));
          }}
        />
        <Select
          placeholder="活动状态"
          style={{ width: 130 }}
          allowClear
          value={filters.status}
          onChange={(val) => {
            setPage(1);
            setFilters((p) => ({ ...p, status: val }));
          }}
          options={[
            { label: '进行中', value: 'ENABLE' },
            { label: '已关闭', value: 'DISABLE' },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={fetchActivities}>
          刷新
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={list}
        scroll={{ x: 1280 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 个${TYPE_META[activeTab].label}活动`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />
    </>
  );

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
            <FireOutlined style={{ marginRight: 8, color: '#fa541c' }} />
            营销活动管理（满减送 / 限时折扣 / 积分商城）
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            统一管理商城满减送阶梯优惠、限时折扣与积分兑换商城活动规则。
          </p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>
          新建{TYPE_META[activeTab].label}活动
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => {
            setActiveTab(k as PromoActivityType);
            setPage(1);
          }}
          items={[
            {
              key: 'REWARD',
              label: (
                <span>
                  <GiftOutlined /> 满减送活动
                </span>
              ),
              children: renderTableSection(),
            },
            {
              key: 'DISCOUNT',
              label: (
                <span>
                  <PercentageOutlined /> 限时折扣活动
                </span>
              ),
              children: renderTableSection(),
            },
            {
              key: 'POINT',
              label: (
                <span>
                  <TrophyOutlined /> 积分商城活动
                </span>
              ),
              children: renderTableSection(),
            },
          ]}
        />
      </Card>

      {/* 新建/编辑活动弹窗 */}
      <Modal
        forceRender
        title={
          editing
            ? `编辑${TYPE_META[formType].label}活动`
            : `新建${TYPE_META[formType].label}活动`
        }
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={760}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col span={10}>
              <Form.Item name="type" label="活动类型" rules={[{ required: true }]}>
                <Radio.Group
                  buttonStyle="solid"
                  disabled={!!editing}
                  onChange={(e) => setFormType(e.target.value)}
                >
                  <Radio.Button value="REWARD">满减送</Radio.Button>
                  <Radio.Button value="DISCOUNT">限时折扣</Radio.Button>
                  <Radio.Button value="POINT">积分商城</Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item
                name="name"
                label="活动名称"
                rules={[
                  { required: true, message: '请输入活动名称' },
                  { max: 128, message: '最多 128 个字符' },
                ]}
              >
                <Input placeholder="如：双十一全场满300减50" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={14}>
              <Form.Item
                name="timeRange"
                label="活动有效时间"
                rules={[{ required: true, message: '请选择活动时间范围' }]}
              >
                <DatePicker.RangePicker showTime style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="status" label="活动状态">
                <Radio.Group buttonStyle="solid">
                  <Radio.Button value="ENABLE">开启</Radio.Button>
                  <Radio.Button value="DISABLE">关闭</Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={14}>
              <Form.Item
                name="spuId"
                label={formType === 'POINT' ? '关联兑换商品 (SPU)' : '关联指定商品（可选，留空为全场）'}
                rules={formType === 'POINT' ? [{ required: true, message: '请选择积分兑换商品' }] : []}
              >
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="留空表示全场通用，或选择指定商品"
                  onChange={(val) => setSelectedSpuId(val)}
                  options={spuList.map((s) => ({
                    label: `[#${s.id}] ${s.name}`,
                    value: s.id,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item
                name="stock"
                label="活动库存（可选）"
                rules={formType === 'POINT' ? [{ required: true, message: '请输入可兑换库存' }] : []}
              >
                <InputNumber min={0} precision={0} style={{ width: '100%' }} placeholder="留空表示不限库存" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="remark" label="活动说明备注">
            <Input placeholder="可选活动说明（最多 500 字）" maxLength={500} />
          </Form.Item>

          <Divider orientation="left" style={{ marginTop: 8 }}>
            {formType === 'POINT'
              ? '积分兑换规则配置（元自动转分提交）'
              : '满减 / 折扣阶梯规则配置（元自动转分提交）'}
          </Divider>

          {formType === 'POINT' ? (
            <Form.List name="pointRules">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Row gutter={12} key={key} align="middle" style={{ marginBottom: 8 }}>
                      <Col span={7}>
                        <Form.Item
                          {...restField}
                          name={[name, 'skuId']}
                          label={name === 0 ? 'SKU 规格（可选）' : undefined}
                          style={{ marginBottom: 0 }}
                        >
                          {availableSkus.length > 0 ? (
                            <Select
                              allowClear
                              placeholder="指定 SKU"
                              options={availableSkus.map((sku) => ({
                                label: `SKU #${sku.id} (${formatYuan(sku.price)})`,
                                value: sku.id,
                              }))}
                            />
                          ) : (
                            <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="SKU ID" />
                          )}
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item
                          {...restField}
                          name={[name, 'point']}
                          label={name === 0 ? '所需积分' : undefined}
                          rules={[{ required: true, message: '必填' }]}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber min={1} precision={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col span={5}>
                        <Form.Item
                          {...restField}
                          name={[name, 'priceYuan']}
                          label={name === 0 ? '加价金额(元)' : undefined}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber min={0} precision={2} prefix="¥" style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Form.Item
                          {...restField}
                          name={[name, 'count']}
                          label={name === 0 ? '限兑次数' : undefined}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber min={1} precision={0} style={{ width: '100%' }} />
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
                    block
                    icon={<PlusOutlined />}
                    onClick={() => add({ skuId: undefined, point: 500, priceYuan: 0, count: 1 })}
                  >
                    添加积分兑换档位
                  </Button>
                </>
              )}
            </Form.List>
          ) : (
            <Form.List name="discountRules">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Row gutter={12} key={key} align="middle" style={{ marginBottom: 8 }}>
                      <Col span={7}>
                        <Form.Item
                          {...restField}
                          name={[name, 'limitPriceYuan']}
                          label={name === 0 ? '满多少元可用 (0=无门槛)' : undefined}
                          rules={[{ required: true, message: '必填' }]}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber min={0} precision={2} prefix="¥" style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col span={7}>
                        <Form.Item
                          {...restField}
                          name={[name, 'benefitType']}
                          label={name === 0 ? '优惠方式' : undefined}
                          rules={[{ required: true }]}
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            options={[
                              { label: '满额直减 (元)', value: 'AMOUNT' },
                              { label: '折扣比例 (1-99%)', value: 'PERCENT' },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          noStyle
                          shouldUpdate={(prev, curr) =>
                            prev.discountRules?.[name]?.benefitType !==
                            curr.discountRules?.[name]?.benefitType
                          }
                        >
                          {({ getFieldValue }) => {
                            const bType = getFieldValue(['discountRules', name, 'benefitType']);
                            return bType === 'PERCENT' ? (
                              <Form.Item
                                {...restField}
                                name={[name, 'discountPercent']}
                                label={name === 0 ? '折扣值 (如85=8.5折)' : undefined}
                                rules={[{ required: true, message: '请输入 1-99' }]}
                                style={{ marginBottom: 0 }}
                              >
                                <InputNumber
                                  min={1}
                                  max={99}
                                  precision={0}
                                  suffix="%"
                                  style={{ width: '100%' }}
                                />
                              </Form.Item>
                            ) : (
                              <Form.Item
                                {...restField}
                                name={[name, 'discountPriceYuan']}
                                label={name === 0 ? '直减金额 (元)' : undefined}
                                rules={[{ required: true, message: '请输入直减金额' }]}
                                style={{ marginBottom: 0 }}
                              >
                                <InputNumber
                                  min={0.01}
                                  precision={2}
                                  prefix="¥"
                                  style={{ width: '100%' }}
                                />
                              </Form.Item>
                            );
                          }}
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
                    block
                    icon={<PlusOutlined />}
                    onClick={() =>
                      add({
                        limitPriceYuan: formType === 'REWARD' ? 200 : 0,
                        benefitType: formType === 'REWARD' ? 'AMOUNT' : 'PERCENT',
                        discountPriceYuan: formType === 'REWARD' ? 40 : undefined,
                        discountPercent: formType === 'DISCOUNT' ? 80 : undefined,
                      })
                    }
                  >
                    添加优惠阶梯规则
                  </Button>
                </>
              )}
            </Form.List>
          )}
        </Form>
      </Modal>

      {/* 活动详情抽屉 */}
      <Drawer
        title={detailRecord ? `营销活动详情 #${detailRecord.id}` : '营销活动详情'}
        width={560}
        open={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
      >
        {detailRecord && (
          <div>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="活动名称">{detailRecord.name}</Descriptions.Item>
              <Descriptions.Item label="活动类型">
                <Tag color={TYPE_META[detailRecord.type]?.color}>
                  {TYPE_META[detailRecord.type]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={detailRecord.status === 'ENABLE' ? 'green' : 'default'}>
                  {detailRecord.status === 'ENABLE' ? '进行中' : '已关闭'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="适用商品">{getSpuName(detailRecord.spuId)}</Descriptions.Item>
              <Descriptions.Item label="活动库存">
                {detailRecord.stock !== null && detailRecord.stock !== undefined
                  ? `${detailRecord.stock} / ${detailRecord.totalStock ?? detailRecord.stock}`
                  : '不限'}
              </Descriptions.Item>
              <Descriptions.Item label="活动时间">
                {dayjs(detailRecord.startTime).format('YYYY-MM-DD HH:mm:ss')} 至{' '}
                {dayjs(detailRecord.endTime).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="备注">{detailRecord.remark || '-'}</Descriptions.Item>
              <Descriptions.Item label="规则摘要">{renderRuleTags(detailRecord)}</Descriptions.Item>
            </Descriptions>

            <Divider orientation="left">规则原始 JSON</Divider>
            <pre
              style={{
                background: '#fafafa',
                padding: 12,
                borderRadius: 6,
                border: '1px solid #f0f0f0',
                fontSize: 12,
                overflow: 'auto',
                maxHeight: 280,
              }}
            >
              {JSON.stringify(detailRecord.rules ?? [], null, 2)}
            </pre>
          </div>
        )}
      </Drawer>
    </div>
  );
}
