'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  AccountBookOutlined,
  BarChartOutlined,
  ContactsOutlined,
  CustomerServiceOutlined,
  FileDoneOutlined,
  FunnelPlotOutlined,
  FundOutlined,
  TeamOutlined,
} from '@ant-design/icons';

/**
 * 批次 F3 - 客户关系管理（crm）模块菜单资源配置
 * 包含顶级目录 crm 以及 7 个业务子路由
 */
export const f3CrmResources: ResourceProps[] = [
  {
    name: 'crm',
    meta: {
      label: '客户关系管理',
      icon: <CustomerServiceOutlined />,
    },
  },
  {
    name: 'crm/clue',
    list: '/crm/clue',
    meta: {
      label: '线索管理',
      icon: <FunnelPlotOutlined />,
      parent: 'crm',
    },
  },
  {
    name: 'crm/customer',
    list: '/crm/customer',
    meta: {
      label: '客户管理',
      icon: <TeamOutlined />,
      parent: 'crm',
    },
  },
  {
    name: 'crm/contact',
    list: '/crm/contact',
    meta: {
      label: '联系人管理',
      icon: <ContactsOutlined />,
      parent: 'crm',
    },
  },
  {
    name: 'crm/business',
    list: '/crm/business',
    meta: {
      label: '商机管理',
      icon: <FundOutlined />,
      parent: 'crm',
    },
  },
  {
    name: 'crm/contract',
    list: '/crm/contract',
    meta: {
      label: '合同管理',
      icon: <FileDoneOutlined />,
      parent: 'crm',
    },
  },
  {
    name: 'crm/receivable',
    list: '/crm/receivable',
    meta: {
      label: '回款管理',
      icon: <AccountBookOutlined />,
      parent: 'crm',
    },
  },
  {
    name: 'crm/statistics',
    list: '/crm/statistics',
    meta: {
      label: 'CRM 统计分析',
      icon: <BarChartOutlined />,
      parent: 'crm',
    },
  },
];
