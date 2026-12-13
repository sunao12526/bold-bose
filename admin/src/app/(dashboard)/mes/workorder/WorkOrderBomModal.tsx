'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { App, Descriptions, Empty, Modal, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { axiosInstance } from '@/lib/axios';
import { BomExplodeRow, MesWorkOrder, SimpleItem } from './types';

interface Props {
  open: boolean;
  workOrder: MesWorkOrder | null;
  items: SimpleItem[];
  onClose: () => void;
}

export const WorkOrderBomModal: React.FC<Props> = ({ open, workOrder, items, onClose }) => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<BomExplodeRow[]>([]);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  useEffect(() => {
    if (!open || !workOrder) return;
    let cancelled = false;
    setLoading(true);
    axiosInstance
      .get('/mes/bom/explode', {
        params: { productItemId: workOrder.productItemId, quantity: workOrder.quantity },
      })
      .then((res) => {
        if (!cancelled) setRows(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setRows([]);
          message.error(err?.message || '展开工单 BOM 物料需求失败');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, workOrder, message]);

  const product = workOrder ? itemMap.get(workOrder.productItemId) : undefined;

  const columns: ColumnsType<BomExplodeRow> = [
    {
      title: '子物料编码',
      dataIndex: 'materialItemId',
      width: 140,
      render: (id: number) => <Typography.Text code>{itemMap.get(id)?.code || `#${id}`}</Typography.Text>,
    },
    {
      title: '子物料名称',
      dataIndex: 'materialItemId',
      render: (id: number) => <b>{itemMap.get(id)?.name || `物料 #${id}`}</b>,
    },
    { title: '单件用量', dataIndex: 'perUnitQty', width: 100 },
    {
      title: '工单总需求量',
      dataIndex: 'requiredQty',
      width: 130,
      render: (v: number) => <Typography.Text strong type="danger">{v}</Typography.Text>,
    },
    { title: '单位', dataIndex: 'unit', width: 80 },
  ];

  return (
    <Modal
      title={workOrder ? `工单物料需求展开 · ${workOrder.code}` : '工单物料需求'}
      open={open}
      width={720}
      footer={null}
      onCancel={onClose}
    >
      {workOrder && (
        <Descriptions size="small" bordered column={3} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="工单名称">{workOrder.name}</Descriptions.Item>
          <Descriptions.Item label="生产产品">
            {product ? `${product.name} (${product.code})` : `物料 #${workOrder.productItemId}`}
          </Descriptions.Item>
          <Descriptions.Item label="计划产量">{workOrder.quantity}</Descriptions.Item>
        </Descriptions>
      )}
      {rows.length === 0 && !loading ? (
        <Empty description="该产品尚未配置 BOM 清单，请前往「生产基础主数据 - BOM 物料清单」配置" />
      ) : (
        <Table
          rowKey="materialItemId"
          size="small"
          loading={loading}
          columns={columns}
          dataSource={rows}
          pagination={false}
        />
      )}
    </Modal>
  );
};
