'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, InputNumber, Modal, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CalculatorOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { BomExplodeRow, MesItem } from './types';

interface Props {
  open: boolean;
  product?: MesItem;
  items: MesItem[];
  onClose: () => void;
}

export const BomExplodeModal: React.FC<Props> = ({ open, product, items, onClose }) => {
  const { message } = App.useApp();
  const [quantity, setQuantity] = useState<number>(100);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<BomExplodeRow[]>([]);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const runExplode = useCallback(
    async (targetQty: number) => {
      if (!product?.id) return;
      const intQty = Math.max(1, Math.floor(targetQty || 1));
      setLoading(true);
      try {
        const res = await axiosInstance.get('/mes/bom/explode', {
          params: { productItemId: product.id, quantity: intQty },
        });
        setRows(Array.isArray(res.data) ? res.data : []);
      } catch (err: any) {
        message.error(err?.message || '展开 BOM 物料需求失败');
      } finally {
        setLoading(false);
      }
    },
    [product?.id, message],
  );

  useEffect(() => {
    if (open && product?.id) {
      setQuantity(100);
      runExplode(100);
    }
  }, [open, product?.id, runExplode]);

  const columns: ColumnsType<BomExplodeRow> = [
    {
      title: '子物料编码',
      dataIndex: 'materialItemId',
      width: 140,
      render: (id: number) => {
        const item = itemMap.get(id);
        return <Typography.Text code>{item?.code || `#${id}`}</Typography.Text>;
      },
    },
    {
      title: '子物料名称',
      dataIndex: 'materialItemId',
      render: (id: number) => {
        const item = itemMap.get(id);
        return item ? <b>{item.name}</b> : `物料 #${id}`;
      },
    },
    {
      title: '规格型号',
      dataIndex: 'materialItemId',
      width: 140,
      render: (id: number) => itemMap.get(id)?.spec || '-',
    },
    { title: '单件用量', dataIndex: 'perUnitQty', width: 100 },
    {
      title: '需求总量',
      dataIndex: 'requiredQty',
      width: 120,
      render: (v: number) => <Typography.Text strong type="danger">{v}</Typography.Text>,
    },
    { title: '单位', dataIndex: 'unit', width: 80 },
  ];

  return (
    <Modal
      title={product ? `BOM 物料需求展开 · ${product.name} (${product.code})` : 'BOM 物料需求展开'}
      open={open}
      width={760}
      footer={null}
      onCancel={onClose}
    >
      <Space style={{ marginBottom: 16 }}>
        <span>计划生产数量：</span>
        <InputNumber
          min={1}
          precision={0}
          value={quantity}
          onChange={(v) => setQuantity(v ?? 1)}
          style={{ width: 140 }}
        />
        <Button type="primary" icon={<CalculatorOutlined />} onClick={() => runExplode(quantity)}>
          重新测算
        </Button>
      </Space>
      <Table
        rowKey="materialItemId"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={false}
      />
    </Modal>
  );
};
