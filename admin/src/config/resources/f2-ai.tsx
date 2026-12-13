'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  ApiOutlined,
  BookOutlined,
  BulbOutlined,
  MessageOutlined,
  RobotOutlined,
} from '@ant-design/icons';

/**
 * 批次 F2 - AI 大模型（ai）模块菜单资源配置
 * 包含顶级目录 ai 以及 4 个业务子路由
 */
export const f2AiResources: ResourceProps[] = [
  {
    name: 'ai',
    meta: {
      label: 'AI 大模型',
      icon: <RobotOutlined />,
    },
  },
  {
    name: 'ai/model',
    list: '/ai/model',
    meta: {
      label: 'API 密钥与模型',
      icon: <ApiOutlined />,
      parent: 'ai',
    },
  },
  {
    name: 'ai/chat',
    list: '/ai/chat',
    meta: {
      label: 'AI 角色与对话',
      icon: <MessageOutlined />,
      parent: 'ai',
    },
  },
  {
    name: 'ai/knowledge',
    list: '/ai/knowledge',
    meta: {
      label: '知识库管理',
      icon: <BookOutlined />,
      parent: 'ai',
    },
  },
  {
    name: 'ai/creation',
    list: '/ai/creation',
    meta: {
      label: 'AI 内容创作',
      icon: <BulbOutlined />,
      parent: 'ai',
    },
  },
];
