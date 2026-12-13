'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  CarOutlined,
  CommentOutlined,
  BarChartOutlined,
  ThunderboltOutlined,
  TeamOutlined,
  ScissorOutlined,
  FireOutlined,
  LayoutOutlined,
  ShareAltOutlined,
} from '@ant-design/icons';

/**
 * 批次 F1 - 商城管理（mall）新增菜单资源定义
 * 统一挂载到父级资源 'mall' 下
 */
export const f1MallResources: ResourceProps[] = [
  {
    name: 'mall/delivery',
    list: '/mall/delivery',
    meta: {
      label: '物流与运费模板',
      icon: <CarOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/comment',
    list: '/mall/comment',
    meta: {
      label: '商品评价',
      icon: <CommentOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/statistics',
    list: '/mall/statistics',
    meta: {
      label: '交易统计',
      icon: <BarChartOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/seckill',
    list: '/mall/seckill',
    meta: {
      label: '秒杀活动',
      icon: <ThunderboltOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/combination',
    list: '/mall/combination',
    meta: {
      label: '拼团活动',
      icon: <TeamOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/bargain',
    list: '/mall/bargain',
    meta: {
      label: '砍价活动',
      icon: <ScissorOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/promotion-activity',
    list: '/mall/promotion-activity',
    meta: {
      label: '营销活动',
      icon: <FireOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/diy',
    list: '/mall/diy',
    meta: {
      label: 'DIY 装修',
      icon: <LayoutOutlined />,
      parent: 'mall',
    },
  },
  {
    name: 'mall/brokerage',
    list: '/mall/brokerage',
    meta: {
      label: '分销管理',
      icon: <ShareAltOutlined />,
      parent: 'mall',
    },
  },
];
