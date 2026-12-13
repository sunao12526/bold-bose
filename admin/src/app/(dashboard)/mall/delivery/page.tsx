'use client';

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback } from 'react';
import {
  App,
  Avatar,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Radio,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
} from 'antd';
import {
  CalculatorOutlined,
  CarOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TruckOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

type CommonStatus = 'ENABLE' | 'DISABLE';

interface ExpressRecord {
  id: number;
  code: string;
  name: string;
  logo?: string | null;
  sort: number;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

interface DeliveryTemplateRecord {
  id: number;
  name: string;
  chargeMode: number;
  sort: number;
  basePrice: number; // 分
  extraPrice: number; // 分
  freePrice?: number | null; // 分
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

const CHARGE_MODE_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '按件计费', color: 'blue' },
  2: { label: '按重量计费', color: 'cyan' },
  3: { label: '按体积计费', color: 'purple' },
};

const formatYuan = (cents?: number | null) => {
  if (cents === undefined || cents === null) return '-';
  return `¥${(cents / 100).toFixed(2)}`;
};

export default function MallDeliveryPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<'express' | 'template'>('express');

  // ==================== 物流公司状态 ====================
  const [expressList, setExpressList] = useState<ExpressRecord[]>([]);
  const [expressTotal, setExpressTotal] = useState(0);
  const [expressLoading, setExpressLoading] = useState(false);
  const [expressPage, setExpressPage] = useState(1);
  const [expressPageSize, setExpressPageSize] = useState(10);
  const [expressFilters, setExpressFilters] = useState<{
    name?: string;
    code?: string;
    status?: CommonStatus;
  }>({});
  const [expressModalOpen, setExpressModalOpen] = useState(false);
  const [editingExpress, setEditingExpress] = useState<ExpressRecord | null>(null);
  const [expressSubmitting, setExpressSubmitting] = useState(false);
  const [expressForm] = Form.useForm();

  // ==================== 运费模板状态 ====================
  const [templateList, setTemplateList] = useState<DeliveryTemplateRecord[]>([]);
  const [templateTotal, setTemplateTotal] = useState(0);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [templatePage, setTemplatePage] = useState(1);
  const [templatePageSize, setTemplatePageSize] = useState(10);
  const [templateFilters, setTemplateFilters] = useState<{
    name?: string;
    status?: CommonStatus;
  }>({});
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<DeliveryTemplateRecord | null>(null);
  const [templateSubmitting, setTemplateSubmitting] = useState(false);
  const [templateForm] = Form.useForm();

  // ==================== 运费试算器状态 ====================
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [calcTemplate, setCalcTemplate] = useState<DeliveryTemplateRecord | null>(null);
  const [calcCount, setCalcCount] = useState<number>(1);
  const [calcOrderYuan, setCalcOrderYuan] = useState<number>(99);

  // 查询物流公司列表
  const fetchExpressList = useCallback(async () => {
    setExpressLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: expressPage,
        pageSize: expressPageSize,
      };
      if (expressFilters.name?.trim()) params.name = expressFilters.name.trim();
      if (expressFilters.code?.trim()) params.code = expressFilters.code.trim();
      if (expressFilters.status) params.status = expressFilters.status;

      const res = await axiosInstance.get('/mall/delivery/express', { params });
      const data = res.data;
      setExpressList(Array.isArray(data?.items) ? data.items : []);
      setExpressTotal(typeof data?.total === 'number' ? data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载物流公司列表失败');
    } finally {
      setExpressLoading(false);
    }
  }, [expressPage, expressPageSize, expressFilters, message]);

  // 查询运费模板列表
  const fetchTemplateList = useCallback(async () => {
    setTemplateLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: templatePage,
        pageSize: templatePageSize,
      };
      if (templateFilters.name?.trim()) params.name = templateFilters.name.trim();
      if (templateFilters.status) params.status = templateFilters.status;

      const res = await axiosInstance.get('/mall/delivery/express-template', { params });
      const data = res.data;
      setTemplateList(Array.isArray(data?.items) ? data.items : []);
      setTemplateTotal(typeof data?.total === 'number' ? data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载运费模板列表失败');
    } finally {
      setTemplateLoading(false);
    }
  }, [templatePage, templatePageSize, templateFilters, message]);

  useEffect(() => {
    if (activeTab === 'express') {
      fetchExpressList();
    } else {
      fetchTemplateList();
    }
  }, [activeTab, fetchExpressList, fetchTemplateList]);

  // 打开新建/编辑物流公司弹窗
  const openExpressModal = (record?: ExpressRecord) => {
    if (record) {
      setEditingExpress(record);
      expressForm.setFieldsValue({
        code: record.code,
        name: record.name,
        logo: record.logo || '',
        sort: record.sort,
        status: record.status,
      });
    } else {
      setEditingExpress(null);
      expressForm.resetFields();
      expressForm.setFieldsValue({ sort: 0, status: 'ENABLE' });
    }
    setExpressModalOpen(true);
  };

  // 提交物流公司表单
  const handleExpressSubmit = async (values: any) => {
    setExpressSubmitting(true);
    try {
      const payload = {
        code: values.code.trim(),
        name: values.name.trim(),
        logo: values.logo?.trim() || null,
        sort: Number(values.sort ?? 0),
        status: values.status as CommonStatus,
      };
      if (editingExpress) {
        await axiosInstance.put(`/mall/delivery/express/${editingExpress.id}`, payload);
        message.success('更新物流公司成功');
      } else {
        await axiosInstance.post('/mall/delivery/express', payload);
        message.success('新增物流公司成功');
      }
      setExpressModalOpen(false);
      fetchExpressList();
    } catch (err: any) {
      message.error(err?.message || '保存物流公司失败');
    } finally {
      setExpressSubmitting(false);
    }
  };

  // 快速切换物流公司状态
  const handleToggleExpressStatus = async (record: ExpressRecord, checked: boolean) => {
    try {
      await axiosInstance.put(`/mall/delivery/express/${record.id}`, {
        status: checked ? 'ENABLE' : 'DISABLE',
      });
      message.success(checked ? '已启用物流公司' : '已停用物流公司');
      fetchExpressList();
    } catch (err: any) {
      message.error(err?.message || '更新状态失败');
    }
  };

  // 删除物流公司
  const handleDeleteExpress = async (id: number) => {
    try {
      await axiosInstance.delete(`/mall/delivery/express/${id}`);
      message.success('删除物流公司成功');
      fetchExpressList();
    } catch (err: any) {
      message.error(err?.message || '删除物流公司失败');
    }
  };

  // 打开新建/编辑运费模板弹窗
  const openTemplateModal = (record?: DeliveryTemplateRecord) => {
    if (record) {
      setEditingTemplate(record);
      templateForm.setFieldsValue({
        name: record.name,
        chargeMode: record.chargeMode ?? 1,
        basePriceYuan: Number((record.basePrice / 100).toFixed(2)),
        extraPriceYuan: Number((record.extraPrice / 100).toFixed(2)),
        freePriceYuan:
          record.freePrice !== undefined && record.freePrice !== null
            ? Number((record.freePrice / 100).toFixed(2))
            : undefined,
        sort: record.sort,
        status: record.status,
      });
    } else {
      setEditingTemplate(null);
      templateForm.resetFields();
      templateForm.setFieldsValue({
        chargeMode: 1,
        basePriceYuan: 8,
        extraPriceYuan: 2,
        freePriceYuan: 99,
        sort: 0,
        status: 'ENABLE',
      });
    }
    setTemplateModalOpen(true);
  };

  // 提交运费模板表单（元 -> 分）
  const handleTemplateSubmit = async (values: any) => {
    setTemplateSubmitting(true);
    try {
      const payload = {
        name: values.name.trim(),
        chargeMode: Number(values.chargeMode ?? 1),
        sort: Number(values.sort ?? 0),
        basePrice: Math.round(Number(values.basePriceYuan ?? 0) * 100),
        extraPrice: Math.round(Number(values.extraPriceYuan ?? 0) * 100),
        freePrice:
          values.freePriceYuan !== undefined &&
          values.freePriceYuan !== null &&
          values.freePriceYuan !== ''
            ? Math.round(Number(values.freePriceYuan) * 100)
            : null,
        status: values.status as CommonStatus,
      };
      if (editingTemplate) {
        await axiosInstance.put(
          `/mall/delivery/express-template/${editingTemplate.id}`,
          payload,
        );
        message.success('更新运费模板成功');
      } else {
        await axiosInstance.post('/mall/delivery/express-template', payload);
        message.success('新增运费模板成功');
      }
      setTemplateModalOpen(false);
      fetchTemplateList();
    } catch (err: any) {
      message.error(err?.message || '保存运费模板失败');
    } finally {
      setTemplateSubmitting(false);
    }
  };

  // 快速切换运费模板状态
  const handleToggleTemplateStatus = async (
    record: DeliveryTemplateRecord,
    checked: boolean,
  ) => {
    try {
      await axiosInstance.put(`/mall/delivery/express-template/${record.id}`, {
        status: checked ? 'ENABLE' : 'DISABLE',
      });
      message.success(checked ? '已启用运费模板' : '已停用运费模板');
      fetchTemplateList();
    } catch (err: any) {
      message.error(err?.message || '更新状态失败');
    }
  };

  // 删除运费模板
  const handleDeleteTemplate = async (id: number) => {
    try {
      await axiosInstance.delete(`/mall/delivery/express-template/${id}`);
      message.success('删除运费模板成功');
      fetchTemplateList();
    } catch (err: any) {
      message.error(err?.message || '删除运费模板失败');
    }
  };

  // 在线试算运费（与后端 calculateDeliveryPrice 逻辑一致）
  const computeSimulatedFee = () => {
    if (!calcTemplate || calcCount <= 0) return { feeCents: 0, isFree: false };
    const orderCents = Math.round(calcOrderYuan * 100);
    if (
      calcTemplate.freePrice !== undefined &&
      calcTemplate.freePrice !== null &&
      orderCents >= calcTemplate.freePrice
    ) {
      return { feeCents: 0, isFree: true };
    }
    const feeCents =
      Math.max(0, calcTemplate.basePrice) +
      Math.max(0, calcCount - 1) * Math.max(0, calcTemplate.extraPrice);
    return { feeCents, isFree: false };
  };

  const expressColumns: ColumnsType<ExpressRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '物流公司',
      key: 'company',
      render: (_, record) => (
        <Space>
          <Avatar
            shape="square"
            size={36}
            src={record.logo || undefined}
            icon={<CarOutlined />}
            style={{ backgroundColor: '#1677ff' }}
          />
          <div>
            <div style={{ fontWeight: 500 }}>{record.name}</div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>编码：{record.code}</div>
          </div>
        </Space>
      ),
    },
    {
      title: '物流编码',
      dataIndex: 'code',
      width: 140,
      render: (val: string) => <Tag color="geekblue">{val}</Tag>,
    },
    { title: '排序', dataIndex: 'sort', width: 90 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (status: CommonStatus, record) => (
        <Switch
          checked={status === 'ENABLE'}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={(checked) => handleToggleExpressStatus(record, checked)}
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
            onClick={() => openExpressModal(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该物流公司吗？"
            onConfirm={() => handleDeleteExpress(record.id)}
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

  const templateColumns: ColumnsType<DeliveryTemplateRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '模板名称',
      dataIndex: 'name',
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: '计费方式',
      dataIndex: 'chargeMode',
      width: 120,
      render: (mode: number) => {
        const info = CHARGE_MODE_MAP[mode] || { label: `方式 ${mode}`, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '计费规则',
      key: 'rule',
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <span>
            首件：<strong style={{ color: '#cf1322' }}>{formatYuan(record.basePrice)}</strong>
            {' / '}续件：<strong>{formatYuan(record.extraPrice)}</strong>
          </span>
          <span style={{ fontSize: 12, color: '#52c41a' }}>
            {record.freePrice !== undefined && record.freePrice !== null
              ? `订单满 ${formatYuan(record.freePrice)} 包邮`
              : '未设置满额包邮'}
          </span>
        </Space>
      ),
    },
    { title: '排序', dataIndex: 'sort', width: 80 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (status: CommonStatus, record) => (
        <Switch
          checked={status === 'ENABLE'}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={(checked) => handleToggleTemplateStatus(record, checked)}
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
      width: 220,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<CalculatorOutlined />}
            onClick={() => {
              setCalcTemplate(record);
              setCalcCount(1);
              setCalcOrderYuan(99);
              setCalcModalOpen(true);
            }}
          >
            试算
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openTemplateModal(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该运费模板吗？"
            onConfirm={() => handleDeleteTemplate(record.id)}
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

  const simResult = computeSimulatedFee();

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
            <CarOutlined style={{ marginRight: 8, color: '#1677ff' }} />
            物流公司与运费模板
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            维护商城支持的快递物流公司字典及商品配送运费计费模板（首件/续件与满额包邮规则）。
          </p>
        </div>
        {activeTab === 'express' ? (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openExpressModal()}
          >
            新增物流公司
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openTemplateModal()}
          >
            新增运费模板
          </Button>
        )}
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'express' | 'template')}
          items={[
            {
              key: 'express',
              label: (
                <span>
                  <TruckOutlined /> 物流公司管理
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索物流公司名称"
                      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ width: 200 }}
                      allowClear
                      value={expressFilters.name}
                      onChange={(e) => {
                        setExpressPage(1);
                        setExpressFilters((prev) => ({ ...prev, name: e.target.value }));
                      }}
                    />
                    <Input
                      placeholder="搜索物流编码"
                      style={{ width: 160 }}
                      allowClear
                      value={expressFilters.code}
                      onChange={(e) => {
                        setExpressPage(1);
                        setExpressFilters((prev) => ({ ...prev, code: e.target.value }));
                      }}
                    />
                    <Select
                      placeholder="状态筛选"
                      style={{ width: 130 }}
                      allowClear
                      value={expressFilters.status}
                      onChange={(val) => {
                        setExpressPage(1);
                        setExpressFilters((prev) => ({ ...prev, status: val }));
                      }}
                      options={[
                        { label: '启用', value: 'ENABLE' },
                        { label: '停用', value: 'DISABLE' },
                      ]}
                    />
                    <Button icon={<ReloadOutlined />} onClick={fetchExpressList}>
                      刷新
                    </Button>
                  </Space>

                  <Table
                    rowKey="id"
                    loading={expressLoading}
                    columns={expressColumns}
                    dataSource={expressList}
                    pagination={{
                      current: expressPage,
                      pageSize: expressPageSize,
                      total: expressTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 家物流公司`,
                      onChange: (p, ps) => {
                        setExpressPage(p);
                        setExpressPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
            {
              key: 'template',
              label: (
                <span>
                  <CalculatorOutlined /> 运费模板与计费规则
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索模板名称"
                      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ width: 220 }}
                      allowClear
                      value={templateFilters.name}
                      onChange={(e) => {
                        setTemplatePage(1);
                        setTemplateFilters((prev) => ({ ...prev, name: e.target.value }));
                      }}
                    />
                    <Select
                      placeholder="状态筛选"
                      style={{ width: 130 }}
                      allowClear
                      value={templateFilters.status}
                      onChange={(val) => {
                        setTemplatePage(1);
                        setTemplateFilters((prev) => ({ ...prev, status: val }));
                      }}
                      options={[
                        { label: '启用', value: 'ENABLE' },
                        { label: '停用', value: 'DISABLE' },
                      ]}
                    />
                    <Button icon={<ReloadOutlined />} onClick={fetchTemplateList}>
                      刷新
                    </Button>
                  </Space>

                  <Table
                    rowKey="id"
                    loading={templateLoading}
                    columns={templateColumns}
                    dataSource={templateList}
                    pagination={{
                      current: templatePage,
                      pageSize: templatePageSize,
                      total: templateTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 个运费模板`,
                      onChange: (p, ps) => {
                        setTemplatePage(p);
                        setTemplatePageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* 物流公司弹窗 */}
      <Modal
        forceRender
        title={editingExpress ? '编辑物流公司' : '新增物流公司'}
        open={expressModalOpen}
        onCancel={() => setExpressModalOpen(false)}
        onOk={() => expressForm.submit()}
        confirmLoading={expressSubmitting}
        width={520}
      >
        <Form form={expressForm} layout="vertical" onFinish={handleExpressSubmit}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="公司名称"
                rules={[
                  { required: true, message: '请输入物流公司名称' },
                  { max: 100, message: '最多 100 个字符' },
                ]}
              >
                <Input placeholder="如：顺丰速运" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="code"
                label="物流编码"
                rules={[
                  { required: true, message: '请输入物流编码' },
                  { max: 64, message: '最多 64 个字符' },
                ]}
              >
                <Input placeholder="如：SF、YTO、ZTO" disabled={!!editingExpress} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="logo"
            label="Logo 图片地址"
            rules={[{ max: 512, message: 'URL 长度不能超过 512' }]}
          >
            <Input placeholder="可选，输入 HTTPS 图片链接" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="sort" label="排序（升序）">
                <InputNumber min={0} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态">
                <Radio.Group buttonStyle="solid">
                  <Radio.Button value="ENABLE">启用</Radio.Button>
                  <Radio.Button value="DISABLE">停用</Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* 运费模板弹窗 */}
      <Modal
        forceRender
        title={editingTemplate ? '编辑运费模板' : '新增运费模板'}
        open={templateModalOpen}
        onCancel={() => setTemplateModalOpen(false)}
        onOk={() => templateForm.submit()}
        confirmLoading={templateSubmitting}
        width={560}
      >
        <Form form={templateForm} layout="vertical" onFinish={handleTemplateSubmit}>
          <Form.Item
            name="name"
            label="模板名称"
            rules={[
              { required: true, message: '请输入运费模板名称' },
              { max: 100, message: '最多 100 个字符' },
            ]}
          >
            <Input placeholder="如：全国通用按件运费（满99包邮）" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="chargeMode" label="计费方式" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: '按件计费', value: 1 },
                    { label: '按重量计费', value: 2 },
                    { label: '按体积计费', value: 3 },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="sort" label="排序（升序）">
                <InputNumber min={0} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="basePriceYuan"
                label="首件运费 (元)"
                rules={[{ required: true, message: '请输入首件运费' }]}
              >
                <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="extraPriceYuan"
                label="续件运费 (元/件)"
                rules={[{ required: true, message: '请输入续件运费' }]}
              >
                <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="freePriceYuan"
                label="满额包邮门槛 (元)"
                tooltip="留空表示不启用满额包邮"
              >
                <InputNumber
                  min={0}
                  precision={2}
                  style={{ width: '100%' }}
                  prefix="¥"
                  placeholder="留空不包邮"
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="启用状态">
            <Radio.Group buttonStyle="solid">
              <Radio.Button value="ENABLE">启用</Radio.Button>
              <Radio.Button value="DISABLE">停用</Radio.Button>
            </Radio.Group>
          </Form.Item>
        </Form>
      </Modal>

      {/* 运费试算弹窗 */}
      <Modal
        title={`运费规则试算 - ${calcTemplate?.name || ''}`}
        open={calcModalOpen}
        onCancel={() => setCalcModalOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setCalcModalOpen(false)}>
            关闭
          </Button>,
        ]}
        width={460}
      >
        {calcTemplate && (
          <div>
            <div style={{ marginBottom: 16, color: '#595959', fontSize: 13 }}>
              首件 {formatYuan(calcTemplate.basePrice)}，每续件{' '}
              {formatYuan(calcTemplate.extraPrice)}，
              {calcTemplate.freePrice !== null && calcTemplate.freePrice !== undefined
                ? `满 ${formatYuan(calcTemplate.freePrice)} 包邮`
                : '不包邮'}
            </div>
            <Row gutter={16}>
              <Col span={12}>
                <div style={{ marginBottom: 6 }}>购买件数</div>
                <InputNumber
                  min={1}
                  precision={0}
                  value={calcCount}
                  onChange={(v) => setCalcCount(Number(v || 1))}
                  style={{ width: '100%' }}
                />
              </Col>
              <Col span={12}>
                <div style={{ marginBottom: 6 }}>商品实付金额 (元)</div>
                <InputNumber
                  min={0}
                  precision={2}
                  value={calcOrderYuan}
                  onChange={(v) => setCalcOrderYuan(Number(v || 0))}
                  style={{ width: '100%' }}
                  prefix="¥"
                />
              </Col>
            </Row>
            <Divider />
            <Statistic
              title="预计运费"
              value={(simResult.feeCents / 100).toFixed(2)}
              prefix="¥"
              suffix={
                simResult.isFree ? (
                  <Tag color="success" style={{ marginLeft: 8 }}>
                    已满足满额包邮条件
                  </Tag>
                ) : undefined
              }
              valueStyle={{ color: simResult.isFree ? '#52c41a' : '#cf1322' }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
