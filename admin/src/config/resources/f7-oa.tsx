'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  AppstoreOutlined,
  AuditOutlined,
  NotificationOutlined,
  SolutionOutlined,
} from '@ant-design/icons';

/**
 * 批次 F7 - 协同办公系统 OA（oa）菜单资源配置
 * 包含顶级目录 oa 以及 3 个业务子路由
 */
export const f7OaResources: ResourceProps[] = [
  {
    name: 'oa',
    meta: {
      label: '协同办公 OA',
      icon: <SolutionOutlined />,
    },
  },
  {
    name: 'oa/notice',
    list: '/oa/notice',
    meta: {
      label: '公告与日程安排',
      icon: <NotificationOutlined />,
      parent: 'oa',
    },
  },
  {
    name: 'oa/resource',
    list: '/oa/resource',
    meta: {
      label: '会议室/公车/用印',
      icon: <AppstoreOutlined />,
      parent: 'oa',
    },
  },
  {
    name: 'oa/workflow',
    list: '/oa/workflow',
    meta: {
      label: '报销与公文流转',
      icon: <AuditOutlined />,
      parent: 'oa',
    },
  },
];
