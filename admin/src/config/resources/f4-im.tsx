'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  CommentOutlined,
  MessageOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';

/**
 * 批次 F4 - 即时通讯（im）模块菜单资源配置
 * 包含顶级目录 im 以及 3 个业务子路由
 */
export const f4ImResources: ResourceProps[] = [
  {
    name: 'im',
    meta: {
      label: '即时通讯',
      icon: <CommentOutlined />,
    },
  },
  {
    name: 'im/friend',
    list: '/im/friend',
    meta: {
      label: '好友关系管理',
      icon: <UserAddOutlined />,
      parent: 'im',
    },
  },
  {
    name: 'im/group',
    list: '/im/group',
    meta: {
      label: '群组与成员管理',
      icon: <TeamOutlined />,
      parent: 'im',
    },
  },
  {
    name: 'im/message',
    list: '/im/message',
    meta: {
      label: '消息与敏感词管理',
      icon: <MessageOutlined />,
      parent: 'im',
    },
  },
];
