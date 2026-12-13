'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  ClockCircleOutlined,
  IdcardOutlined,
  PayCircleOutlined,
  TeamOutlined,
} from '@ant-design/icons';

/**
 * 批次 F6 - 人力资源管理系统 HRM（hrm）菜单资源配置
 * 包含顶级目录 hrm 以及 3 个业务子路由
 */
export const f6HrmResources: ResourceProps[] = [
  {
    name: 'hrm',
    meta: {
      label: '人力资源 HRM',
      icon: <TeamOutlined />,
    },
  },
  {
    name: 'hrm/employee',
    list: '/hrm/employee',
    meta: {
      label: '员工档案与合同',
      icon: <IdcardOutlined />,
      parent: 'hrm',
    },
  },
  {
    name: 'hrm/attendance',
    list: '/hrm/attendance',
    meta: {
      label: '考勤打卡与请假',
      icon: <ClockCircleOutlined />,
      parent: 'hrm',
    },
  },
  {
    name: 'hrm/payroll',
    list: '/hrm/payroll',
    meta: {
      label: '社保薪资与绩效',
      icon: <PayCircleOutlined />,
      parent: 'hrm',
    },
  },
];
