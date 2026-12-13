'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  BuildOutlined,
  DatabaseOutlined,
  SafetyCertificateOutlined,
  ScheduleOutlined,
} from '@ant-design/icons';

/**
 * 批次 F5 - 制造执行系统 MES（mes）模块菜单资源配置
 * 包含顶级目录 mes 以及 3 个业务子路由
 */
export const f5MesResources: ResourceProps[] = [
  {
    name: 'mes',
    meta: {
      label: '制造执行 MES',
      icon: <BuildOutlined />,
    },
  },
  {
    name: 'mes/master',
    list: '/mes/master',
    meta: {
      label: '生产基础主数据',
      icon: <DatabaseOutlined />,
      parent: 'mes',
    },
  },
  {
    name: 'mes/workorder',
    list: '/mes/workorder',
    meta: {
      label: '生产工单与报工',
      icon: <ScheduleOutlined />,
      parent: 'mes',
    },
  },
  {
    name: 'mes/quality',
    list: '/mes/quality',
    meta: {
      label: '质检安灯与维保',
      icon: <SafetyCertificateOutlined />,
      parent: 'mes',
    },
  },
];
