'use client';

import React from 'react';
import type { ResourceProps } from '@refinedev/core';
import {
  AlertOutlined,
  CloudServerOutlined,
  CloudUploadOutlined,
  ClusterOutlined,
  HddOutlined,
} from '@ant-design/icons';

/**
 * 批次 F4 - 物联网 IoT（iot）模块菜单资源配置
 * 包含顶级目录 iot 以及 4 个业务子路由
 */
export const f4IotResources: ResourceProps[] = [
  {
    name: 'iot',
    meta: {
      label: '物联网 IoT',
      icon: <CloudServerOutlined />,
    },
  },
  {
    name: 'iot/product',
    list: '/iot/product',
    meta: {
      label: '产品与物模型',
      icon: <ClusterOutlined />,
      parent: 'iot',
    },
  },
  {
    name: 'iot/device',
    list: '/iot/device',
    meta: {
      label: '设备与分组管理',
      icon: <HddOutlined />,
      parent: 'iot',
    },
  },
  {
    name: 'iot/alert',
    list: '/iot/alert',
    meta: {
      label: '告警规则与记录',
      icon: <AlertOutlined />,
      parent: 'iot',
    },
  },
  {
    name: 'iot/ota',
    list: '/iot/ota',
    meta: {
      label: 'OTA 固件与升级',
      icon: <CloudUploadOutlined />,
      parent: 'iot',
    },
  },
];
