'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  BookOutlined,
  CheckSquareOutlined,
  FolderOpenOutlined,
  ProjectOutlined,
} from '@ant-design/icons';

/**
 * 批次 F7 - 项目管理与团队知识库 PMS（pms）菜单资源配置
 * 包含顶级目录 pms 以及 3 个业务子路由
 */
export const f7PmsResources: ResourceProps[] = [
  {
    name: 'pms',
    meta: {
      label: '项目管理 PMS',
      icon: <ProjectOutlined />,
    },
  },
  {
    name: 'pms/project',
    list: '/pms/project',
    meta: {
      label: '项目与迭代规划',
      icon: <FolderOpenOutlined />,
      parent: 'pms',
    },
  },
  {
    name: 'pms/task',
    list: '/pms/task',
    meta: {
      label: '工作项与工时登记',
      icon: <CheckSquareOutlined />,
      parent: 'pms',
    },
  },
  {
    name: 'pms/wiki',
    list: '/pms/wiki',
    meta: {
      label: '团队知识库与回收站',
      icon: <BookOutlined />,
      parent: 'pms',
    },
  },
];
