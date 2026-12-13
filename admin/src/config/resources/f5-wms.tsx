'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  ContainerOutlined,
  FileSyncOutlined,
  HomeOutlined,
  StockOutlined,
} from '@ant-design/icons';

/**
 * 批次 F5 - 仓储管理系统 WMS（wms）菜单资源配置
 * 包含顶级目录 wms 以及 3 个业务子路由
 */
export const f5WmsResources: ResourceProps[] = [
  {
    name: 'wms',
    meta: {
      label: '仓储管理 WMS',
      icon: <ContainerOutlined />,
    },
  },
  {
    name: 'wms/warehouse',
    list: '/wms/warehouse',
    meta: {
      label: '仓库与基础资料',
      icon: <HomeOutlined />,
      parent: 'wms',
    },
  },
  {
    name: 'wms/stock',
    list: '/wms/stock',
    meta: {
      label: '实时库存与流水',
      icon: <StockOutlined />,
      parent: 'wms',
    },
  },
  {
    name: 'wms/order',
    list: '/wms/order',
    meta: {
      label: '出入移盘单据',
      icon: <FileSyncOutlined />,
      parent: 'wms',
    },
  },
];
