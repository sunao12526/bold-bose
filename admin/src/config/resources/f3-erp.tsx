'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  AccountBookOutlined,
  BarChartOutlined,
  DatabaseOutlined,
  GoldOutlined,
  InboxOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';

/**
 * 批次 F3 - 进销存 ERP（erp）菜单资源配置
 */
export const f3ErpResources: ResourceProps[] = [
  // 顶级目录：进销存 ERP
  {
    name: 'erp',
    meta: {
      label: '进销存 ERP',
      icon: <DatabaseOutlined />,
    },
  },
  {
    name: 'erp/product',
    list: '/erp/product',
    meta: {
      label: '产品与分类单位',
      icon: <GoldOutlined />,
      parent: 'erp',
    },
  },
  {
    name: 'erp/warehouse',
    list: '/erp/warehouse',
    meta: {
      label: '仓库与库存',
      icon: <InboxOutlined />,
      parent: 'erp',
    },
  },
  {
    name: 'erp/purchase',
    list: '/erp/purchase',
    meta: {
      label: '采购管理',
      icon: <ShoppingCartOutlined />,
      parent: 'erp',
    },
  },
  {
    name: 'erp/sale',
    list: '/erp/sale',
    meta: {
      label: '销售管理',
      icon: <ShopOutlined />,
      parent: 'erp',
    },
  },
  {
    name: 'erp/finance',
    list: '/erp/finance',
    meta: {
      label: '财务收付款',
      icon: <AccountBookOutlined />,
      parent: 'erp',
    },
  },
  {
    name: 'erp/statistics',
    list: '/erp/statistics',
    meta: {
      label: 'ERP 统计看板',
      icon: <BarChartOutlined />,
      parent: 'erp',
    },
  },
];
