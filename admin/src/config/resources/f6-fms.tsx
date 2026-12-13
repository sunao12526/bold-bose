'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  AccountBookOutlined,
  BarChartOutlined,
  BookOutlined,
  FileTextOutlined,
} from '@ant-design/icons';

/**
 * 批次 F6 - 财务会计系统 FMS（fms）菜单资源配置
 * 包含顶级目录 fms 以及 3 个业务子路由
 */
export const f6FmsResources: ResourceProps[] = [
  {
    name: 'fms',
    meta: {
      label: '财务会计 FMS',
      icon: <AccountBookOutlined />,
    },
  },
  {
    name: 'fms/account',
    list: '/fms/account',
    meta: {
      label: '账套与会计科目',
      icon: <BookOutlined />,
      parent: 'fms',
    },
  },
  {
    name: 'fms/voucher',
    list: '/fms/voucher',
    meta: {
      label: '记账凭证与过账',
      icon: <FileTextOutlined />,
      parent: 'fms',
    },
  },
  {
    name: 'fms/report',
    list: '/fms/report',
    meta: {
      label: '报表与期末结账',
      icon: <BarChartOutlined />,
      parent: 'fms',
    },
  },
];
