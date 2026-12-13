'use client';

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback } from 'react';
import {
  App,
  Avatar,
  Button,
  Card,
  Descriptions,
  Divider,
  Drawer,
  Form,
  Image,
  Input,
  Modal,
  Rate,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  CommentOutlined,
  EyeOutlined,
  MessageOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { axiosInstance } from '@/lib/axios';

const { Text, Paragraph } = Typography;

interface CommentRecord {
  id: number;
  memberId: number;
  userNickname: string;
  userAvatar?: string | null;
  anonymous: boolean;
  orderId?: number | null;
  orderItemId?: number | null;
  spuId: number;
  spuName: string;
  skuId?: number | null;
  visible: boolean;
  scores: number;
  descriptionScores: number;
  benefitScores: number;
  content: string;
  picUrls?: string[] | null;
  replyStatus: boolean;
  replyUserId?: number | null;
  replyContent?: string | null;
  replyTime?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SpuOption {
  id: number;
  name: string;
}

export default function MallCommentPage() {
  const { message } = App.useApp();

  const [list, setList] = useState<CommentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 筛选条件
  const [spuName, setSpuName] = useState('');
  const [spuId, setSpuId] = useState<number | undefined>(undefined);
  const [visibleFilter, setVisibleFilter] = useState<string | undefined>(undefined);
  const [replyStatusFilter, setReplyStatusFilter] = useState<string | undefined>(undefined);
  const [spuOptions, setSpuOptions] = useState<SpuOption[]>([]);

  // 回复弹窗
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [replyTarget, setReplyTarget] = useState<CommentRecord | null>(null);
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyForm] = Form.useForm();

  // 详情抽屉
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [detailRecord, setDetailRecord] = useState<CommentRecord | null>(null);

  // 加载商品下拉列表，方便按商品筛选
  useEffect(() => {
    axiosInstance
      .get('/mall/spu', { params: { page: 1, pageSize: 100 } })
      .then((res) => {
        const items = Array.isArray(res.data?.items)
          ? res.data.items
          : Array.isArray(res.data)
            ? res.data
            : [];
        setSpuOptions(items.map((s: any) => ({ id: s.id, name: s.name })));
      })
      .catch(() => {
        // 忽略商品字典加载失败，仍可按商品名称关键词筛选
      });
  }, []);

  // 分页查询商品评价
  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize };
      if (spuName.trim()) params.spuName = spuName.trim();
      if (spuId !== undefined) params.spuId = spuId;
      if (visibleFilter !== undefined) params.visible = visibleFilter;
      if (replyStatusFilter !== undefined) params.replyStatus = replyStatusFilter;

      const res = await axiosInstance.get('/mall/product/comment', { params });
      const data = res.data;
      setList(Array.isArray(data?.items) ? data.items : []);
      setTotal(typeof data?.total === 'number' ? data.total : 0);
    } catch (err: any) {
      message.error(err?.message || '加载商品评价列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, spuName, spuId, visibleFilter, replyStatusFilter, message]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // 切换显示/隐藏
  const handleToggleVisible = async (record: CommentRecord, visible: boolean) => {
    try {
      await axiosInstance.put(`/mall/product/comment/${record.id}/visible`, {
        visible,
      });
      message.success(visible ? '评价已设为前台显示' : '评价已隐藏');
      fetchComments();
      if (detailRecord?.id === record.id) {
        setDetailRecord({ ...detailRecord, visible });
      }
    } catch (err: any) {
      message.error(err?.message || '更新显示状态失败');
    }
  };

  // 打开商家回复弹窗
  const openReplyModal = (record: CommentRecord) => {
    setReplyTarget(record);
    replyForm.setFieldsValue({
      replyContent: record.replyContent || '',
    });
    setReplyModalOpen(true);
  };

  // 提交商家回复
  const handleReplySubmit = async (values: { replyContent: string }) => {
    if (!replyTarget) return;
    setReplySubmitting(true);
    try {
      const res = await axiosInstance.put(
        `/mall/product/comment/${replyTarget.id}/reply`,
        { replyContent: values.replyContent.trim() },
      );
      message.success('商家回复已提交');
      setReplyModalOpen(false);
      fetchComments();
      if (detailRecord?.id === replyTarget.id && res.data) {
        setDetailRecord(res.data);
      }
    } catch (err: any) {
      message.error(err?.message || '回复评价失败');
    } finally {
      setReplySubmitting(false);
    }
  };

  const columns: ColumnsType<CommentRecord> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '评价会员',
      key: 'member',
      width: 170,
      render: (_, record) => (
        <Space>
          <Avatar
            src={record.anonymous ? undefined : record.userAvatar || undefined}
            icon={<UserOutlined />}
          />
          <div>
            <div style={{ fontWeight: 500 }}>
              {record.userNickname}
              {record.anonymous && (
                <Tag color="default" style={{ marginLeft: 6 }}>
                  匿名
                </Tag>
              )}
            </div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              会员 ID: {record.memberId}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: '商品信息',
      key: 'spu',
      width: 210,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, color: '#1677ff' }}>{record.spuName}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            SPU #{record.spuId}
            {record.skuId ? ` | SKU #${record.skuId}` : ''}
            {record.orderId ? ` | 订单 #${record.orderId}` : ''}
          </Text>
        </div>
      ),
    },
    {
      title: '综合评分',
      key: 'scores',
      width: 175,
      render: (_, record) => (
        <div>
          <Rate disabled value={record.scores} style={{ fontSize: 14 }} />
          <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
            描述 {record.descriptionScores} 分 · 服务 {record.benefitScores} 分
          </div>
        </div>
      ),
    },
    {
      title: '评价内容与晒图',
      key: 'content',
      render: (_, record) => {
        const pics = Array.isArray(record.picUrls) ? record.picUrls.filter(Boolean) : [];
        return (
          <div style={{ maxWidth: 320 }}>
            <Paragraph ellipsis={{ rows: 2, expandable: true, symbol: '展开' }} style={{ marginBottom: pics.length ? 6 : 0 }}>
              {record.content}
            </Paragraph>
            {pics.length > 0 && (
              <Image.PreviewGroup>
                <Space size={6} wrap>
                  {pics.slice(0, 4).map((url, idx) => (
                    <Image
                      key={`${record.id}-pic-${idx}`}
                      src={url}
                      alt={`晒图${idx + 1}`}
                      width={44}
                      height={44}
                      style={{ objectFit: 'cover', borderRadius: 4 }}
                    />
                  ))}
                  {pics.length > 4 && <Tag>+{pics.length - 4}</Tag>}
                </Space>
              </Image.PreviewGroup>
            )}
          </div>
        );
      },
    },
    {
      title: '商家回复',
      key: 'reply',
      width: 210,
      render: (_, record) =>
        record.replyStatus ? (
          <div>
            <Tag color="green">已回复</Tag>
            <Paragraph
              ellipsis={{ rows: 2 }}
              style={{ margin: '4px 0 0', fontSize: 12, color: '#595959' }}
            >
              {record.replyContent}
            </Paragraph>
          </div>
        ) : (
          <Tag color="orange">待回复</Tag>
        ),
    },
    {
      title: '前台显示',
      dataIndex: 'visible',
      width: 100,
      render: (visible: boolean, record) => (
        <Switch
          checked={visible}
          checkedChildren="显示"
          unCheckedChildren="隐藏"
          onChange={(checked) => handleToggleVisible(record, checked)}
        />
      ),
    },
    {
      title: '评价时间',
      dataIndex: 'createdAt',
      width: 165,
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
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
            icon={<MessageOutlined />}
            onClick={() => openReplyModal(record)}
          >
            {record.replyStatus ? '修改回复' : '回复'}
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <CommentOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          商品评价管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          查看会员对商城商品的评分与评价内容，支持前台显示/隐藏控制及商家官方回复。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            placeholder="搜索商品名称"
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
            style={{ width: 200 }}
            allowClear
            value={spuName}
            onChange={(e) => {
              setPage(1);
              setSpuName(e.target.value);
            }}
          />
          <Select
            placeholder="按商品筛选"
            style={{ width: 220 }}
            allowClear
            showSearch
            optionFilterProp="label"
            value={spuId}
            onChange={(val) => {
              setPage(1);
              setSpuId(val);
            }}
            options={spuOptions.map((s) => ({
              label: `[#${s.id}] ${s.name}`,
              value: s.id,
            }))}
          />
          <Select
            placeholder="前台显示状态"
            style={{ width: 140 }}
            allowClear
            value={visibleFilter}
            onChange={(val) => {
              setPage(1);
              setVisibleFilter(val);
            }}
            options={[
              { label: '显示中', value: 'true' },
              { label: '已隐藏', value: 'false' },
            ]}
          />
          <Select
            placeholder="商家回复状态"
            style={{ width: 140 }}
            allowClear
            value={replyStatusFilter}
            onChange={(val) => {
              setPage(1);
              setReplyStatusFilter(val);
            }}
            options={[
              { label: '已回复', value: 'true' },
              { label: '待回复', value: 'false' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={fetchComments}>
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
            showTotal: (t) => `共 ${t} 条商品评价`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
        />
      </Card>

      {/* 商家回复弹窗 */}
      <Modal
        forceRender
        title={replyTarget ? `商家回复评价 #${replyTarget.id}` : '商家回复评价'}
        open={replyModalOpen}
        onCancel={() => setReplyModalOpen(false)}
        onOk={() => replyForm.submit()}
        confirmLoading={replySubmitting}
        width={560}
      >
        {replyTarget && (
          <div
            style={{
              marginBottom: 16,
              padding: 12,
              background: '#fafafa',
              borderRadius: 6,
              border: '1px solid #f0f0f0',
            }}
          >
            <div style={{ fontWeight: 500, marginBottom: 4 }}>
              {replyTarget.userNickname} 评价了《{replyTarget.spuName}》
            </div>
            <div style={{ color: '#595959', fontSize: 13 }}>{replyTarget.content}</div>
          </div>
        )}
        <Form form={replyForm} layout="vertical" onFinish={handleReplySubmit}>
          <Form.Item
            name="replyContent"
            label="商家回复内容"
            rules={[
              { required: true, message: '请输入回复内容' },
              { max: 1000, message: '回复内容不能超过 1000 个字符' },
            ]}
          >
            <Input.TextArea
              rows={4}
              showCount
              maxLength={1000}
              placeholder="请输入专业、友好的商家回复内容..."
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* 评价详情抽屉 */}
      <Drawer
        title={detailRecord ? `评价详情 #${detailRecord.id}` : '评价详情'}
        width={600}
        open={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
        extra={
          detailRecord && (
            <Button
              type="primary"
              size="small"
              icon={<MessageOutlined />}
              onClick={() => openReplyModal(detailRecord)}
            >
              {detailRecord.replyStatus ? '修改回复' : '立即回复'}
            </Button>
          )
        }
      >
        {detailRecord && (
          <div>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="评价会员">
                {detailRecord.userNickname} (ID: {detailRecord.memberId})
              </Descriptions.Item>
              <Descriptions.Item label="是否匿名">
                {detailRecord.anonymous ? <Tag>匿名评价</Tag> : <Tag color="blue">实名评价</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="商品名称" span={2}>
                {detailRecord.spuName} (SPU #{detailRecord.spuId})
              </Descriptions.Item>
              <Descriptions.Item label="SKU ID">{detailRecord.skuId ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="关联订单 ID">{detailRecord.orderId ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="综合评分">
                <Rate disabled value={detailRecord.scores} style={{ fontSize: 14 }} />
              </Descriptions.Item>
              <Descriptions.Item label="前台展示">
                <Switch
                  checked={detailRecord.visible}
                  checkedChildren="显示"
                  unCheckedChildren="隐藏"
                  onChange={(checked) => handleToggleVisible(detailRecord, checked)}
                />
              </Descriptions.Item>
              <Descriptions.Item label="描述相符">{detailRecord.descriptionScores} 分</Descriptions.Item>
              <Descriptions.Item label="服务/物流评分">{detailRecord.benefitScores} 分</Descriptions.Item>
              <Descriptions.Item label="评价时间" span={2}>
                {dayjs(detailRecord.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            </Descriptions>

            <Divider>评价内容</Divider>
            <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{detailRecord.content}</Paragraph>

            {Array.isArray(detailRecord.picUrls) && detailRecord.picUrls.length > 0 && (
              <>
                <Divider>买家晒图</Divider>
                <Image.PreviewGroup>
                  <Space wrap size={12}>
                    {detailRecord.picUrls.map((url, idx) => (
                      <Image
                        key={`drawer-pic-${idx}`}
                        src={url}
                        alt={`晒图${idx + 1}`}
                        width={96}
                        height={96}
                        style={{ objectFit: 'cover', borderRadius: 6 }}
                      />
                    ))}
                  </Space>
                </Image.PreviewGroup>
              </>
            )}

            <Divider>商家回复</Divider>
            {detailRecord.replyStatus ? (
              <Card size="small" style={{ background: '#f6ffed', borderColor: '#b7eb8f' }}>
                <Paragraph style={{ marginBottom: 8 }}>{detailRecord.replyContent}</Paragraph>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  回复人 ID：{detailRecord.replyUserId ?? '-'} · 回复时间：
                  {detailRecord.replyTime
                    ? dayjs(detailRecord.replyTime).format('YYYY-MM-DD HH:mm:ss')
                    : '-'}
                </Text>
              </Card>
            ) : (
              <Text type="secondary">暂未回复该评价</Text>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
