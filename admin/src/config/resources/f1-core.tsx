'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  ApartmentOutlined,
  ApiOutlined,
  AppstoreAddOutlined,
  BugOutlined,
  DashboardOutlined,
  EnvironmentOutlined,
  ShareAltOutlined,
  WalletOutlined,
} from '@ant-design/icons';

export const f1CoreResources: ResourceProps[] = [
  // 系统管理（system）新增路由
  {
    name: 'system/tenant',
    list: '/system/tenant',
    meta: {
      label: '租户管理',
      icon: <ApartmentOutlined />,
      parent: 'system',
    },
  },
  {
    name: 'system/tenant-package',
    list: '/system/tenant-package',
    meta: {
      label: '租户套餐',
      icon: <AppstoreAddOutlined />,
      parent: 'system',
    },
  },
  {
    name: 'system/social',
    list: '/system/social',
    meta: {
      label: '三方社交',
      icon: <ShareAltOutlined />,
      parent: 'system',
    },
  },
  {
    name: 'system/area',
    list: '/system/area',
    meta: {
      label: '地区管理',
      icon: <EnvironmentOutlined />,
      parent: 'system',
    },
  },

  // 基础设施（infra）新增路由
  {
    name: 'infra/api-access-log',
    list: '/infra/api-access-log',
    meta: {
      label: 'API 访问日志',
      icon: <ApiOutlined />,
      parent: 'infra',
    },
  },
  {
    name: 'infra/api-error-log',
    list: '/infra/api-error-log',
    meta: {
      label: 'API 错误日志',
      icon: <BugOutlined />,
      parent: 'infra',
    },
  },
  {
    name: 'infra/redis',
    list: '/infra/redis',
    meta: {
      label: 'Redis 监控',
      icon: <DashboardOutlined />,
      parent: 'infra',
    },
  },

  // 支付中心（pay）新增路由
  {
    name: 'pay/wallet',
    list: '/pay/wallet',
    meta: {
      label: '会员钱包',
      icon: <WalletOutlined />,
      parent: 'pay',
    },
  },
];
