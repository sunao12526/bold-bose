'use client';

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback } from 'react';
import {
  App,
  Badge,
  Button,
  Card,
  Col,
  Divider,
  Drawer,
  Empty,
  Form,
  Image,
  Input,
  Modal,
  Popconfirm,
  Row,
  Segmented,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
} from 'antd';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CheckCircleOutlined,
  CodeOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FileOutlined,
  LayoutOutlined,
  MobileOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

interface DiyComponentItem {
  id: string;
  type: string;
  title: string;
  subtitle?: string;
  backgroundColor?: string;
}

interface DiyPropertyConfig {
  pageTitle?: string;
  themeColor?: string;
  backgroundColor?: string;
  components?: DiyComponentItem[];
  [key: string]: any;
}

interface DiyTemplateRecord {
  id: number;
  name: string;
  used: boolean;
  usedTime?: string | null;
  remark?: string | null;
  previewPicUrls?: string[] | null;
  property?: DiyPropertyConfig | null;
  createdAt: string;
  updatedAt: string;
}

interface DiyPageRecord {
  id: number;
  templateId?: number | null;
  name: string;
  remark?: string | null;
  previewPicUrls?: string[] | null;
  property?: DiyPropertyConfig | null;
  createdAt: string;
  updatedAt: string;
}

const COMPONENT_TYPE_OPTIONS = [
  { label: '搜索栏 (SearchBar)', value: 'SearchBar', color: '#e6f4ff' },
  { label: '轮播图 (Banner)', value: 'Banner', color: '#fff1f0' },
  { label: '金刚区导航 (MenuGrid)', value: 'MenuGrid', color: '#f6ffed' },
  { label: '公告栏 (NoticeBar)', value: 'NoticeBar', color: '#fffbe6' },
  { label: '秒杀专区 (SeckillCard)', value: 'SeckillCard', color: '#fff2e8' },
  { label: '拼团专区 (CombinationCard)', value: 'CombinationCard', color: '#f9f0ff' },
  { label: '商品列表 (ProductList)', value: 'ProductList', color: '#e6fffb' },
  { label: '魔方图片 (ImageCube)', value: 'ImageCube', color: '#fcffe6' },
];

const DEFAULT_PROPERTY: DiyPropertyConfig = {
  pageTitle: '商城首页',
  themeColor: '#1677ff',
  backgroundColor: '#f5f5f5',
  components: [
    { id: 'c1', type: 'SearchBar', title: '搜索商品关键词', subtitle: '顶部搜索框' },
    { id: 'c2', type: 'Banner', title: '主视觉轮播图', subtitle: '支持多图轮播跳转' },
    { id: 'c3', type: 'MenuGrid', title: '快捷分类入口', subtitle: '4列/5列图标导航' },
    { id: 'c4', type: 'ProductList', title: '精选商品推荐', subtitle: '双列瀑布流展示' },
  ],
};

export default function MallDiyPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<'template' | 'page'>('template');

  // 全部模板字典（给装修页面下拉关联用）
  const [templateOptions, setTemplateOptions] = useState<DiyTemplateRecord[]>([]);

  // ==================== 装修模板状态 ====================
  const [tplList, setTplList] = useState<DiyTemplateRecord[]>([]);
  const [tplTotal, setTplTotal] = useState(0);
  const [tplLoading, setTplLoading] = useState(false);
  const [tplPage, setTplPage] = useState(1);
  const [tplPageSize, setTplPageSize] = useState(10);
  const [tplSearchName, setTplSearchName] = useState('');

  // ==================== 装修页面状态 ====================
  const [pageList, setPageList] = useState<DiyPageRecord[]>([]);
  const [pageTotal, setPageTotal] = useState(0);
  const [pageLoading, setPageLoading] = useState(false);
  const [pageNum, setPageNum] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pageSearchName, setPageSearchName] = useState('');
  const [pageFilterTemplateId, setPageFilterTemplateId] = useState<number | undefined>(undefined);

  // ==================== 通用新建/编辑弹窗（模板 & 页面共用可视化+JSON配置器） ====================
  const [editorKind, setEditorKind] = useState<'template' | 'page'>('template');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editorSubmitting, setEditorSubmitting] = useState(false);
  const [configMode, setConfigMode] = useState<'visual' | 'json'>('visual');
  const [visualConfig, setVisualConfig] = useState<DiyPropertyConfig>(DEFAULT_PROPERTY);
  const [jsonText, setJsonText] = useState<string>(JSON.stringify(DEFAULT_PROPERTY, null, 2));
  const [editorForm] = Form.useForm();

  // ==================== 预览抽屉 ====================
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewPics, setPreviewPics] = useState<string[]>([]);
  const [previewProperty, setPreviewProperty] = useState<DiyPropertyConfig | null>(null);

  const loadTemplateOptions = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/mall/diy/template/page', {
        params: { page: 1, pageSize: 100 },
      });
      setTemplateOptions(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch {
      // 忽略
    }
  }, []);

  useEffect(() => {
    loadTemplateOptions();
  }, [loadTemplateOptions]);

  const fetchTemplates = useCallback(async () => {
    setTplLoading(true);
    try {
      const params: Record<string, unknown> = { page: tplPage, pageSize: tplPageSize };
      if (tplSearchName.trim()) params.name = tplSearchName.trim();
      const res = await axiosInstance.get('/mall/diy/template/page', { params });
      setTplList(Array.isArray(res.data?.items) ? res.data.items : []);
      setTplTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载装修模板失败');
    } finally {
      setTplLoading(false);
    }
  }, [tplPage, tplPageSize, tplSearchName, message]);

  const fetchPages = useCallback(async () => {
    setPageLoading(true);
    try {
      const params: Record<string, unknown> = { page: pageNum, pageSize };
      if (pageSearchName.trim()) params.name = pageSearchName.trim();
      if (pageFilterTemplateId !== undefined) params.templateId = pageFilterTemplateId;
      const res = await axiosInstance.get('/mall/diy/page/page', { params });
      setPageList(Array.isArray(res.data?.items) ? res.data.items : []);
      setPageTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载装修页面失败');
    } finally {
      setPageLoading(false);
    }
  }, [pageNum, pageSize, pageSearchName, pageFilterTemplateId, message]);

  useEffect(() => {
    if (activeTab === 'template') {
      fetchTemplates();
    } else {
      fetchPages();
    }
  }, [activeTab, fetchTemplates, fetchPages]);

  const openEditor = (kind: 'template' | 'page', record?: DiyTemplateRecord | DiyPageRecord) => {
    setEditorKind(kind);
    setConfigMode('visual');

    if (record) {
      setEditingId(record.id);
      const prop: DiyPropertyConfig =
        record.property && typeof record.property === 'object'
          ? {
              pageTitle: record.property.pageTitle || record.name,
              themeColor: record.property.themeColor || '#1677ff',
              backgroundColor: record.property.backgroundColor || '#f5f5f5',
              ...record.property,
              components: Array.isArray(record.property.components)
                ? record.property.components
                : [],
            }
          : { ...DEFAULT_PROPERTY, pageTitle: record.name };
      setVisualConfig(prop);
      setJsonText(JSON.stringify(prop, null, 2));
      editorForm.setFieldsValue({
        name: record.name,
        remark: record.remark ?? '',
        templateId: 'templateId' in record ? record.templateId ?? undefined : undefined,
        previewPicUrlsText: Array.isArray(record.previewPicUrls)
          ? record.previewPicUrls.join('\n')
          : '',
      });
    } else {
      setEditingId(null);
      const freshProp: DiyPropertyConfig = {
        ...DEFAULT_PROPERTY,
        components: DEFAULT_PROPERTY.components?.map((c) => ({ ...c })),
      };
      setVisualConfig(freshProp);
      setJsonText(JSON.stringify(freshProp, null, 2));
      editorForm.resetFields();
    }
    setEditorOpen(true);
  };

  // 模式切换同步 JSON 与可视化配置
  const handleModeSwitch = (nextMode: 'visual' | 'json') => {
    if (nextMode === 'json') {
      setJsonText(JSON.stringify(visualConfig, null, 2));
      setConfigMode('json');
    } else {
      try {
        const parsed = JSON.parse(jsonText || '{}');
        setVisualConfig({
          pageTitle: parsed.pageTitle || '商城页面',
          themeColor: parsed.themeColor || '#1677ff',
          backgroundColor: parsed.backgroundColor || '#f5f5f5',
          ...parsed,
          components: Array.isArray(parsed.components) ? parsed.components : [],
        });
        setConfigMode('visual');
      } catch {
        message.error('当前 JSON 格式无效，请修正后再切换到可视化模式');
      }
    }
  };

  const addComponent = (type: string) => {
    const meta = COMPONENT_TYPE_OPTIONS.find((o) => o.value === type);
    const nextComp: DiyComponentItem = {
      id: `comp_${Date.now()}`,
      type,
      title: meta ? meta.label.split(' ')[0] : type,
      subtitle: '点击右侧属性可自定义标题与说明',
    };
    const next = {
      ...visualConfig,
      components: [...(visualConfig.components || []), nextComp],
    };
    setVisualConfig(next);
    setJsonText(JSON.stringify(next, null, 2));
  };

  const moveComponent = (index: number, delta: -1 | 1) => {
    const comps = [...(visualConfig.components || [])];
    const target = index + delta;
    if (target < 0 || target >= comps.length) return;
    [comps[index], comps[target]] = [comps[target], comps[index]];
    const next = { ...visualConfig, components: comps };
    setVisualConfig(next);
    setJsonText(JSON.stringify(next, null, 2));
  };

  const updateComponent = (index: number, patch: Partial<DiyComponentItem>) => {
    const comps = [...(visualConfig.components || [])];
    comps[index] = { ...comps[index], ...patch };
    const next = { ...visualConfig, components: comps };
    setVisualConfig(next);
    setJsonText(JSON.stringify(next, null, 2));
  };

  const removeComponent = (index: number) => {
    const comps = [...(visualConfig.components || [])];
    comps.splice(index, 1);
    const next = { ...visualConfig, components: comps };
    setVisualConfig(next);
    setJsonText(JSON.stringify(next, null, 2));
  };

  const handleEditorSubmit = async (values: any) => {
    let propertyObj: any = visualConfig;
    if (configMode === 'json') {
      try {
        propertyObj = JSON.parse(jsonText || '{}');
      } catch {
        message.error('装修属性 JSON 语法有误，请检查后再提交');
        return;
      }
    }

    const previewPicUrls = String(values.previewPicUrlsText || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setEditorSubmitting(true);
    try {
      if (editorKind === 'template') {
        const payload = {
          name: values.name.trim(),
          remark: values.remark?.trim() || null,
          previewPicUrls,
          property: propertyObj,
        };
        if (editingId) {
          await axiosInstance.put(`/mall/diy/template/${editingId}`, payload);
          message.success('更新装修模板成功');
        } else {
          await axiosInstance.post('/mall/diy/template', payload);
          message.success('创建装修模板成功');
        }
        setEditorOpen(false);
        fetchTemplates();
        loadTemplateOptions();
      } else {
        const payload = {
          templateId:
            values.templateId !== undefined && values.templateId !== null
              ? Number(values.templateId)
              : null,
          name: values.name.trim(),
          remark: values.remark?.trim() || null,
          previewPicUrls,
          property: propertyObj,
        };
        if (editingId) {
          await axiosInstance.put(`/mall/diy/page/${editingId}`, payload);
          message.success('更新装修页面成功');
        } else {
          await axiosInstance.post('/mall/diy/page', payload);
          message.success('创建装修页面成功');
        }
        setEditorOpen(false);
        fetchPages();
      }
    } catch (err: any) {
      message.error(err?.message || '保存装修配置失败');
    } finally {
      setEditorSubmitting(false);
    }
  };

  const handleUseTemplate = async (id: number) => {
    try {
      await axiosInstance.put(`/mall/diy/template/${id}/use`);
      message.success('已将该模板设为当前生效的商城首页模板');
      fetchTemplates();
      loadTemplateOptions();
    } catch (err: any) {
      message.error(err?.message || '启用装修模板失败');
    }
  };

  const handleDeleteTemplate = async (id: number) => {
    try {
      await axiosInstance.delete(`/mall/diy/template/${id}`);
      message.success('删除装修模板成功');
      fetchTemplates();
      loadTemplateOptions();
    } catch (err: any) {
      message.error(err?.message || '删除装修模板失败');
    }
  };

  const handleDeletePage = async (id: number) => {
    try {
      await axiosInstance.delete(`/mall/diy/page/${id}`);
      message.success('删除装修页面成功');
      fetchPages();
    } catch (err: any) {
      message.error(err?.message || '删除装修页面失败');
    }
  };

  const openPreview = (
    title: string,
    pics?: string[] | null,
    property?: DiyPropertyConfig | null,
  ) => {
    setPreviewTitle(title);
    setPreviewPics(Array.isArray(pics) ? pics.filter(Boolean) : []);
    setPreviewProperty(property || {});
    setPreviewOpen(true);
  };

  const getTemplateName = (templateId?: number | null) => {
    if (!templateId) return '独立装修页面';
    const tpl = templateOptions.find((t) => t.id === templateId);
    return tpl ? `${tpl.name} (#${templateId})` : `模板 #${templateId}`;
  };

  const templateColumns: ColumnsType<DiyTemplateRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '模板名称',
      key: 'name',
      render: (_, record) => (
        <Space>
          <span style={{ fontWeight: 500 }}>{record.name}</span>
          {record.used && (
            <Tag color="success" icon={<CheckCircleOutlined />}>
              当前使用中
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: '预览图',
      dataIndex: 'previewPicUrls',
      width: 120,
      render: (urls?: string[] | null) =>
        Array.isArray(urls) && urls.length > 0 ? (
          <Image
            src={urls[0]}
            alt="预览图"
            width={44}
            height={44}
            style={{ objectFit: 'cover', borderRadius: 4 }}
          />
        ) : (
          <Tag>暂无预览图</Tag>
        ),
    },
    {
      title: '组件数',
      key: 'components',
      width: 100,
      render: (_, record) => {
        const count = Array.isArray(record.property?.components)
          ? record.property.components.length
          : 0;
        return <Tag color="blue">{count} 个组件</Tag>;
      },
    },
    { title: '备注说明', dataIndex: 'remark', render: (v?: string | null) => v || '-' },
    {
      title: '启用时间',
      dataIndex: 'usedTime',
      width: 165,
      render: (v?: string | null) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: '操作',
      key: 'action',
      width: 280,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => openPreview(record.name, record.previewPicUrls, record.property)}
          >
            预览
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditor('template', record)}
          >
            装修
          </Button>
          {!record.used && (
            <Popconfirm
              title="确定启用该模板作为商城当前首页模板吗？"
              onConfirm={() => handleUseTemplate(record.id)}
              okText="确定启用"
              cancelText="取消"
            >
              <Button type="link" size="small" icon={<CheckCircleOutlined />}>
                启用
              </Button>
            </Popconfirm>
          )}
          <Popconfirm
            title="确定删除该装修模板吗？"
            disabled={record.used}
            onConfirm={() => handleDeleteTemplate(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              disabled={record.used}
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const pageColumns: ColumnsType<DiyPageRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '页面名称',
      dataIndex: 'name',
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: '所属装修模板',
      dataIndex: 'templateId',
      width: 200,
      render: (tid?: number | null) => (
        <Tag color={tid ? 'geekblue' : 'default'}>{getTemplateName(tid)}</Tag>
      ),
    },
    {
      title: '组件数',
      key: 'components',
      width: 100,
      render: (_, record) => {
        const count = Array.isArray(record.property?.components)
          ? record.property.components.length
          : 0;
        return <Tag color="cyan">{count} 个组件</Tag>;
      },
    },
    { title: '备注说明', dataIndex: 'remark', render: (v?: string | null) => v || '-' },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 165,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss'),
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
            icon={<EyeOutlined />}
            onClick={() => openPreview(record.name, record.previewPicUrls, record.property)}
          >
            预览
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditor('page', record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该装修页面吗？"
            onConfirm={() => handleDeletePage(record.id)}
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

  const renderMobileMockup = (prop: DiyPropertyConfig | null, title: string) => {
    const comps = Array.isArray(prop?.components) ? prop.components : [];
    const themeColor = prop?.themeColor || '#1677ff';
    const bgColor = prop?.backgroundColor || '#f5f5f5';
    return (
      <div
        style={{
          width: 340,
          margin: '0 auto',
          border: '8px solid #1f1f1f',
          borderRadius: 28,
          overflow: 'hidden',
          background: bgColor,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        }}
      >
        <div
          style={{
            background: themeColor,
            color: '#fff',
            padding: '12px 16px',
            textAlign: 'center',
            fontWeight: 600,
            fontSize: 15,
          }}
        >
          {prop?.pageTitle || title || '商城页面'}
        </div>
        <div style={{ padding: 12, minHeight: 420 }}>
          {comps.length === 0 ? (
            <Empty description="暂无页面组件" style={{ marginTop: 80 }} />
          ) : (
            comps.map((comp, idx) => {
              const meta = COMPONENT_TYPE_OPTIONS.find((o) => o.value === comp.type);
              return (
                <div
                  key={comp.id || idx}
                  style={{
                    background: comp.backgroundColor || meta?.color || '#fff',
                    borderRadius: 8,
                    padding: '12px 14px',
                    marginBottom: 10,
                    border: '1px solid rgba(0,0,0,0.06)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13 }}>{comp.title || comp.type}</strong>
                    <Tag style={{ marginRight: 0 }}>{comp.type}</Tag>
                  </div>
                  {comp.subtitle && (
                    <div style={{ fontSize: 12, color: '#595959', marginTop: 4 }}>
                      {comp.subtitle}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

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
            <LayoutOutlined style={{ marginRight: 8, color: '#1677ff' }} />
            商城 DIY 可视化装修
          </h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            管理商城装修模板与子页面，支持可视化组件编排、JSON 属性直编、一键启用与移动端预览。
          </p>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => openEditor(activeTab)}
        >
          {activeTab === 'template' ? '新建装修模板' : '新建装修页面'}
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'template' | 'page')}
          items={[
            {
              key: 'template',
              label: (
                <span>
                  <LayoutOutlined /> 装修模板列表
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索装修模板名称"
                      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ width: 220 }}
                      allowClear
                      value={tplSearchName}
                      onChange={(e) => {
                        setTplPage(1);
                        setTplSearchName(e.target.value);
                      }}
                    />
                    <Button icon={<ReloadOutlined />} onClick={fetchTemplates}>
                      刷新
                    </Button>
                  </Space>

                  <Table
                    rowKey="id"
                    loading={tplLoading}
                    columns={templateColumns}
                    dataSource={tplList}
                    scroll={{ x: 1120 }}
                    pagination={{
                      current: tplPage,
                      pageSize: tplPageSize,
                      total: tplTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 套装修模板`,
                      onChange: (p, ps) => {
                        setTplPage(p);
                        setTplPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
            {
              key: 'page',
              label: (
                <span>
                  <FileOutlined /> 装修页面列表
                </span>
              ),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Input
                      placeholder="搜索装修页面名称"
                      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ width: 200 }}
                      allowClear
                      value={pageSearchName}
                      onChange={(e) => {
                        setPageNum(1);
                        setPageSearchName(e.target.value);
                      }}
                    />
                    <Select
                      placeholder="按所属模板筛选"
                      style={{ width: 220 }}
                      allowClear
                      value={pageFilterTemplateId}
                      onChange={(val) => {
                        setPageNum(1);
                        setPageFilterTemplateId(val);
                      }}
                      options={templateOptions.map((t) => ({
                        label: `[#${t.id}] ${t.name}${t.used ? ' (使用中)' : ''}`,
                        value: t.id,
                      }))}
                    />
                    <Button icon={<ReloadOutlined />} onClick={fetchPages}>
                      刷新
                    </Button>
                  </Space>

                  <Table
                    rowKey="id"
                    loading={pageLoading}
                    columns={pageColumns}
                    dataSource={pageList}
                    scroll={{ x: 1080 }}
                    pagination={{
                      current: pageNum,
                      pageSize,
                      total: pageTotal,
                      showSizeChanger: true,
                      showTotal: (t) => `共 ${t} 个装修页面`,
                      onChange: (p, ps) => {
                        setPageNum(p);
                        setPageSize(ps);
                      },
                    }}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* 新建/编辑 DIY 装修配置弹窗 */}
      <Modal
        forceRender
        title={`${editingId ? '编辑' : '新建'}${editorKind === 'template' ? '装修模板' : '装修页面'}`}
        open={editorOpen}
        onCancel={() => setEditorOpen(false)}
        onOk={() => editorForm.submit()}
        confirmLoading={editorSubmitting}
        width={960}
      >
        <Form form={editorForm} layout="vertical" onFinish={handleEditorSubmit}>
          <Row gutter={16}>
            <Col span={editorKind === 'page' ? 8 : 12}>
              <Form.Item
                name="name"
                label={editorKind === 'template' ? '模板名称' : '页面名称'}
                rules={[
                  { required: true, message: '请输入名称' },
                  { max: 100, message: '最多 100 个字符' },
                ]}
              >
                <Input placeholder="如：春季大促首页模板" />
              </Form.Item>
            </Col>
            {editorKind === 'page' && (
              <Col span={8}>
                <Form.Item name="templateId" label="所属装修模板（可选）">
                  <Select
                    allowClear
                    placeholder="选择所属模板"
                    options={templateOptions.map((t) => ({
                      label: `[#${t.id}] ${t.name}`,
                      value: t.id,
                    }))}
                  />
                </Form.Item>
              </Col>
            )}
            <Col span={editorKind === 'page' ? 8 : 12}>
              <Form.Item name="remark" label="备注说明">
                <Input placeholder="可选备注（最多 500 字）" maxLength={500} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="previewPicUrlsText"
            label="预览图 URL（每行一条，可选）"
          >
            <Input.TextArea rows={2} placeholder="https://example.com/preview1.png" />
          </Form.Item>

          <Divider style={{ margin: '12px 0' }} />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <span style={{ fontWeight: 600 }}>页面属性与组件编排 (property)</span>
            <Segmented
              value={configMode}
              onChange={(val) => handleModeSwitch(val as 'visual' | 'json')}
              options={[
                { label: '可视化组件编排', value: 'visual', icon: <MobileOutlined /> },
                { label: 'JSON 源码编辑', value: 'json', icon: <CodeOutlined /> },
              ]}
            />
          </div>

          {configMode === 'visual' ? (
            <Row gutter={16}>
              <Col span={14}>
                <Row gutter={12} style={{ marginBottom: 12 }}>
                  <Col span={10}>
                    <div style={{ fontSize: 12, marginBottom: 4 }}>页面标题</div>
                    <Input
                      value={visualConfig.pageTitle}
                      onChange={(e) =>
                        setVisualConfig((prev) => ({ ...prev, pageTitle: e.target.value }))
                      }
                      placeholder="导航栏标题"
                    />
                  </Col>
                  <Col span={7}>
                    <div style={{ fontSize: 12, marginBottom: 4 }}>主题色</div>
                    <Input
                      value={visualConfig.themeColor}
                      onChange={(e) =>
                        setVisualConfig((prev) => ({ ...prev, themeColor: e.target.value }))
                      }
                      placeholder="#1677ff"
                    />
                  </Col>
                  <Col span={7}>
                    <div style={{ fontSize: 12, marginBottom: 4 }}>页面背景色</div>
                    <Input
                      value={visualConfig.backgroundColor}
                      onChange={(e) =>
                        setVisualConfig((prev) => ({
                          ...prev,
                          backgroundColor: e.target.value,
                        }))
                      }
                      placeholder="#f5f5f5"
                    />
                  </Col>
                </Row>

                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>
                    点击添加组件到页面：
                  </div>
                  <Space wrap size={[6, 6]}>
                    {COMPONENT_TYPE_OPTIONS.map((opt) => (
                      <Button
                        key={opt.value}
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => addComponent(opt.value)}
                      >
                        {opt.label.split(' ')[0]}
                      </Button>
                    ))}
                  </Space>
                </div>

                <div
                  style={{
                    maxHeight: 310,
                    overflowY: 'auto',
                    padding: 8,
                    background: '#fafafa',
                    borderRadius: 6,
                    border: '1px solid #f0f0f0',
                  }}
                >
                  {(visualConfig.components || []).length === 0 ? (
                    <Empty description="暂无组件，点击上方按钮添加" />
                  ) : (
                    (visualConfig.components || []).map((comp, idx) => (
                      <Card
                        key={comp.id || idx}
                        size="small"
                        style={{ marginBottom: 8 }}
                        title={
                          <Space>
                            <Badge count={idx + 1} color="#1677ff" />
                            <Tag color="blue">{comp.type}</Tag>
                          </Space>
                        }
                        extra={
                          <Space size={4}>
                            <Button
                              type="text"
                              size="small"
                              icon={<ArrowUpOutlined />}
                              disabled={idx === 0}
                              onClick={() => moveComponent(idx, -1)}
                            />
                            <Button
                              type="text"
                              size="small"
                              icon={<ArrowDownOutlined />}
                              disabled={idx === (visualConfig.components?.length || 1) - 1}
                              onClick={() => moveComponent(idx, 1)}
                            />
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<DeleteOutlined />}
                              onClick={() => removeComponent(idx)}
                            />
                          </Space>
                        }
                      >
                        <Row gutter={8}>
                          <Col span={12}>
                            <Input
                              size="small"
                              addonBefore="标题"
                              value={comp.title}
                              onChange={(e) => updateComponent(idx, { title: e.target.value })}
                            />
                          </Col>
                          <Col span={12}>
                            <Input
                              size="small"
                              addonBefore="说明"
                              value={comp.subtitle}
                              onChange={(e) => updateComponent(idx, { subtitle: e.target.value })}
                            />
                          </Col>
                        </Row>
                      </Card>
                    ))
                  )}
                </div>
              </Col>

              <Col span={10}>
                {renderMobileMockup(visualConfig, editorForm.getFieldValue('name'))}
              </Col>
            </Row>
          ) : (
            <div>
              <Input.TextArea
                rows={14}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                style={{ fontFamily: 'monospace', fontSize: 13 }}
                placeholder='{"pageTitle": "商城首页", "components": []}'
              />
              <div style={{ marginTop: 8, textAlign: 'right' }}>
                <Button
                  size="small"
                  onClick={() => {
                    try {
                      setJsonText(JSON.stringify(JSON.parse(jsonText), null, 2));
                      message.success('JSON 格式化成功');
                    } catch {
                      message.error('JSON 格式有误，无法格式化');
                    }
                  }}
                >
                  校验并格式化 JSON
                </Button>
              </div>
            </div>
          )}
        </Form>
      </Modal>

      {/* 移动端效果预览抽屉 */}
      <Drawer
        title={`装修效果预览 - ${previewTitle}`}
        width={460}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
      >
        {renderMobileMockup(previewProperty, previewTitle)}

        {previewPics.length > 0 && (
          <>
            <Divider>配置预览图</Divider>
            <Image.PreviewGroup>
              <Space wrap>
                {previewPics.map((url, idx) => (
                  <Image
                    key={idx}
                    src={url}
                    alt={`预览图${idx + 1}`}
                    width={96}
                    height={96}
                    style={{ objectFit: 'cover', borderRadius: 6 }}
                  />
                ))}
              </Space>
            </Image.PreviewGroup>
          </>
        )}

        <Divider>属性 JSON 结构</Divider>
        <pre
          style={{
            background: '#fafafa',
            padding: 10,
            borderRadius: 6,
            border: '1px solid #f0f0f0',
            fontSize: 12,
            maxHeight: 220,
            overflow: 'auto',
          }}
        >
          {JSON.stringify(previewProperty ?? {}, null, 2)}
        </pre>
      </Drawer>
    </div>
  );
}
