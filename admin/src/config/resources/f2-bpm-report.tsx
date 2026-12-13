'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  ApartmentOutlined,
  AuditOutlined,
  BarChartOutlined,
  FileExcelOutlined,
  FundProjectionScreenOutlined,
  NodeIndexOutlined,
  PartitionOutlined,
} from '@ant-design/icons';

/**
 * 批次 F2 - 工作流管理（bpm）与报表大屏（report）菜单资源配置
 */
export const f2BpmReportResources: ResourceProps[] = [
  // 顶级目录：工作流管理（bpm）
  {
    name: 'bpm',
    meta: {
      label: '工作流管理',
      icon: <PartitionOutlined />,
    },
  },
  {
    name: 'bpm/definition',
    list: '/bpm/definition',
    meta: {
      label: '流程定义与表单',
      icon: <ApartmentOutlined />,
      parent: 'bpm',
    },
  },
  {
    name: 'bpm/instance',
    list: '/bpm/instance',
    meta: {
      label: '流程实例',
      icon: <NodeIndexOutlined />,
      parent: 'bpm',
    },
  },
  {
    name: 'bpm/task',
    list: '/bpm/task',
    meta: {
      label: '我的任务与审批',
      icon: <AuditOutlined />,
      parent: 'bpm',
    },
  },

  // 顶级目录：报表与大屏（report）
  {
    name: 'report',
    meta: {
      label: '报表与大屏',
      icon: <BarChartOutlined />,
    },
  },
  {
    name: 'report/goview',
    list: '/report/goview',
    meta: {
      label: 'GoView 大屏',
      icon: <FundProjectionScreenOutlined />,
      parent: 'report',
    },
  },
  {
    name: 'report/file',
    list: '/report/file',
    meta: {
      label: '报表文件',
      icon: <FileExcelOutlined />,
      parent: 'report',
    },
  },
];
