'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Empty, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CalculatorOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { MesItem, MesProductBom, fmtTime } from './types';
import { BomModal } from './BomModal';
import { BomExplodeModal } from './BomExplodeModal';

interface Props {
  active: boolean;
  items: MesItem[];
}

export const BomTab: React.FC<Props> = ({ active, items }) => {
  const { message } = App.useApp();
  const [productItemId, setProductItemId] = useState<number | undefined>(undefined);
  const [boms, setBoms] = useState<MesProductBom[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MesProductBom | null>(null);
  const [explodeOpen, setExplodeOpen] = useState(false);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const productOptions = useMemo(() => {
    const sorted = [...items].sort((a, b) => {
      if (a.itemOrProd === 'PRODUCT' && b.itemOrProd !== 'PRODUCT') return -1;
      if (a.itemOrProd !== 'PRODUCT' && b.itemOrProd === 'PRODUCT') return 1;
      return b.id - a.id;
    });
    return sorted.map((i) => ({
      value: i.id,
      label: `[${i.itemOrProd === 'PRODUCT' ? '成品' : '物料'}] ${i.name} (${i.code})`,
    }));
  }, [items]);

  useEffect(() => {
    if (productItemId !== undefined || items.length === 0) return;
    const firstProd = items.find((i) => i.itemOrProd === 'PRODUCT') || items[0];
    if (firstProd) setProductItemId(firstProd.id);
  }, [items, productItemId]);

  const loadBom = useCallback(async () => {
    if (!productItemId) {
      setBoms([]);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.get('/mes/bom/list', { params: { productItemId } });
      setBoms(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '加载产品 BOM 清单失败');
    } finally {
      setLoading(false);
    }
  }, [productItemId, message]);

  useEffect(() => {
    if (active && productItemId) loadBom();
  }, [active, productItemId, loadBom]);

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/mes/bom/${id}`);
      message.success('BOM 子物料项已删除');
      loadBom();
    } catch (err: any) {
      message.error(err?.message || '删除 BOM 项失败');
    }
  };

  const selectedProduct = productItemId ? itemMap.get(productItemId) : undefined;

  const columns: ColumnsType<MesProductBom> = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: '子物料编码',
      dataIndex: 'materialItemId',
      width: 140,
      render: (id: number) => <Typography.Text code>{itemMap.get(id)?.code || `#${id}`}</Typography.Text>,
    },
    {
      title: '子物料名称',
      dataIndex: 'materialItemId',
      width: 180,
      ellipsis: true,
      render: (id: number) => {
        const it = itemMap.get(id);
        return it ? <b>{it.name}</b> : `物料 #${id}`;
      },
    },
    {
      title: '规格型号',
      dataIndex: 'materialItemId',
      width: 150,
      ellipsis: true,
      render: (id: number) => itemMap.get(id)?.spec || '-',
    },
    {
      title: '单件用量',
      dataIndex: 'quantity',
      width: 110,
      render: (v: number) => <Tag color="processing">{v}</Tag>,
    },
    { title: '单位', dataIndex: 'unit', width: 80 },
    { title: '备注', dataIndex: 'remark', ellipsis: true, render: (v?: string | null) => v || '-' },
    { title: '更新时间', dataIndex: 'updatedAt', width: 165, render: fmtTime },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); setModalOpen(true); }}>
            编辑
          </Button>
          <Popconfirm title="确认删除该 BOM 项？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Space>
          <span>选择成品 / 产品：</span>
          <Select
            showSearch
            optionFilterProp="label"
            style={{ width: 320 }}
            placeholder="请选择要维护 BOM 的产品"
            value={productItemId}
            onChange={setProductItemId}
            options={productOptions}
          />
        </Space>
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={!productItemId}
            onClick={() => { setEditing(null); setModalOpen(true); }}
          >
            添加子物料
          </Button>
          <Button
            icon={<CalculatorOutlined />}
            disabled={!productItemId}
            onClick={() => setExplodeOpen(true)}
          >
            物料需求展开
          </Button>
          <Button icon={<ReloadOutlined />} disabled={!productItemId} onClick={loadBom}>
            刷新
          </Button>
        </Space>
      </div>
      {!productItemId ? (
        <Empty description="请先在「物料与产品」中新增成品后再配置 BOM 清单" />
      ) : (
        <Table
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={boms}
          scroll={{ x: 1080 }}
          pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
        />
      )}
      <BomModal
        open={modalOpen}
        productItemId={productItemId}
        editing={editing}
        items={items}
        onClose={() => setModalOpen(false)}
        onSuccess={loadBom}
      />
      <BomExplodeModal
        open={explodeOpen}
        product={selectedProduct}
        items={items}
        onClose={() => setExplodeOpen(false)}
      />
    </>
  );
};
