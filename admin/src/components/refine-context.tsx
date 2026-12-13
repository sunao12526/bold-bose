'use client';

import React from 'react';
import { Refine } from '@refinedev/core';
import routerProvider from '@refinedev/nextjs-router';
import { ThemedLayout, useNotificationProvider } from '@refinedev/antd';
import { ConfigProvider, App, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';

import { authProvider } from '../providers/auth-provider';
import { dataProvider } from '../providers/data-provider';
import { f1CoreResources } from '../config/resources/f1-core';
import { f1MallResources } from '../config/resources/f1-mall';
import { f2BpmReportResources } from '../config/resources/f2-bpm-report';
import { f2AiResources } from '../config/resources/f2-ai';
import { f3CrmResources } from '../config/resources/f3-crm';
import { f3ErpResources } from '../config/resources/f3-erp';
import { f4IotResources } from '../config/resources/f4-iot';
import { f4ImResources } from '../config/resources/f4-im';
import { f5WmsResources } from '../config/resources/f5-wms';
import { f5MesResources } from '../config/resources/f5-mes';
import { f6HrmResources } from '../config/resources/f6-hrm';
import { f6FmsResources } from '../config/resources/f6-fms';
import { f7OaResources } from '../config/resources/f7-oa';
import { f7PmsResources } from '../config/resources/f7-pms';

import {
  SettingOutlined,
  DatabaseOutlined,
  ShopOutlined,
  TeamOutlined,
  TransactionOutlined,
  UserOutlined,
  MenuOutlined,
  BookOutlined,
  ControlOutlined,
  WalletOutlined,
  MailOutlined,
  MonitorOutlined,
  FileTextOutlined,
  ToolOutlined,
  FileOutlined,
  CodeOutlined,
  ScheduleOutlined,
  AppstoreOutlined,
  CopyrightOutlined,
  TagsOutlined,
  ShoppingOutlined,
  ReloadOutlined,
  GiftOutlined,
  TrophyOutlined,
  HistoryOutlined,
  SlidersOutlined,
  OrderedListOutlined,
  RollbackOutlined,
  SolutionOutlined,
  PartitionOutlined,
  NotificationOutlined,
  PhoneOutlined,
  MessageOutlined,
  SafetyCertificateOutlined,
  LoginOutlined,
  KeyOutlined,
  PictureOutlined,
  WechatOutlined,
} from '@ant-design/icons';

import '@refinedev/antd/dist/reset.css';

export const RefineContext: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 6,
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial',
        },
      }}
    >
      <App>
        <Refine
          routerProvider={routerProvider}
          dataProvider={dataProvider}
          authProvider={authProvider}
          notificationProvider={useNotificationProvider}
          resources={[
            // Parent: Health R&D Knowledge Platform
            {
              name: 'health-rd',
              meta: {
                label: '大健康研发平台',
                icon: <BookOutlined />,
              },
            },
            {
              name: 'health-rd/dashboard',
              list: '/health-rd',
              meta: {
                label: '研发现状总览',
                icon: <AppstoreOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/material',
              list: '/health-rd/material',
              meta: {
                label: '药食同源原料库',
                icon: <DatabaseOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/ingredient',
              list: '/health-rd/ingredient',
              meta: {
                label: '天然活性成分库',
                icon: <CodeOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/formula',
              list: '/health-rd/formula',
              meta: {
                label: '产品配方库',
                icon: <ShopOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/target',
              list: '/health-rd/target',
              meta: {
                label: '作用靶点数据库',
                icon: <SafetyCertificateOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/literature',
              list: '/health-rd/literature',
              meta: {
                label: '文献证据库',
                icon: <FileTextOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/function',
              list: '/health-rd/function',
              meta: {
                label: '健康功能分类',
                icon: <TagsOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/regulation',
              list: '/health-rd/regulation',
              meta: {
                label: '法规知识库',
                icon: <ControlOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/competitor',
              list: '/health-rd/competitor',
              meta: {
                label: '竞品数据库',
                icon: <ShoppingOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/process',
              list: '/health-rd/process',
              meta: {
                label: '工艺技术数据库',
                icon: <ToolOutlined />,
                parent: 'health-rd',
              },
            },
            {
              name: 'health-rd/supplier',
              list: '/health-rd/supplier',
              meta: {
                label: '供应链数据库',
                icon: <SolutionOutlined />,
                parent: 'health-rd',
              },
            },

            // Parent: System
            {
              name: 'system',
              meta: {
                label: '系统管理',
                icon: <SettingOutlined />,
              },
            },
            {
              name: 'system/user',
              list: '/system/user',
              meta: {
                label: '用户管理',
                icon: <UserOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/role',
              list: '/system/role',
              meta: {
                label: '角色管理',
                icon: <TeamOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/menu',
              list: '/system/menu',
              meta: {
                label: '菜单管理',
                icon: <MenuOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/dict',
              list: '/system/dict',
              meta: {
                label: '字典管理',
                icon: <BookOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/config',
              list: '/system/config',
              meta: {
                label: '参数配置',
                icon: <ControlOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/notify-template',
              list: '/system/notify-template',
              meta: {
                label: '通知模板',
                icon: <MailOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/user-session',
              list: '/system/user-session',
              meta: {
                label: '在线用户',
                icon: <MonitorOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/posts',
              list: '/system/posts',
              meta: {
                label: '岗位管理',
                icon: <SolutionOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/dept',
              list: '/system/dept',
              meta: {
                label: '部门管理',
                icon: <PartitionOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/notice',
              list: '/system/notice',
              meta: {
                label: '通知公告',
                icon: <NotificationOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/sms',
              meta: {
                label: '短信管理',
                icon: <MessageOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/sms/channel',
              list: '/system/sms/channel',
              meta: {
                label: '短信渠道',
                icon: <PhoneOutlined />,
                parent: 'system/sms',
              },
            },
            {
              name: 'system/sms/template',
              list: '/system/sms/template',
              meta: {
                label: '短信模板',
                icon: <FileTextOutlined />,
                parent: 'system/sms',
              },
            },
            {
              name: 'system/sms/log',
              list: '/system/sms/log',
              meta: {
                label: '短信日志',
                icon: <HistoryOutlined />,
                parent: 'system/sms',
              },
            },
            {
              name: 'system/sms/code',
              list: '/system/sms/code',
              meta: {
                label: '验证码日志',
                icon: <SafetyCertificateOutlined />,
                parent: 'system/sms',
              },
            },
            {
              name: 'system/mail',
              meta: {
                label: '邮件管理',
                icon: <MailOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/mail/account',
              list: '/system/mail/account',
              meta: {
                label: '邮箱账号',
                icon: <UserOutlined />,
                parent: 'system/mail',
              },
            },
            {
              name: 'system/mail/template',
              list: '/system/mail/template',
              meta: {
                label: '邮件模板',
                icon: <FileTextOutlined />,
                parent: 'system/mail',
              },
            },
            {
              name: 'system/mail/log',
              list: '/system/mail/log',
              meta: {
                label: '邮件日志',
                icon: <HistoryOutlined />,
                parent: 'system/mail',
              },
            },
            {
              name: 'system/oauth2-client',
              list: '/system/oauth2-client',
              meta: {
                label: 'OAuth2 客户端',
                icon: <SafetyCertificateOutlined />,
                parent: 'system',
              },
            },
            {
              name: 'system/login-log',
              list: '/system/login-log',
              meta: {
                label: '登录日志',
                icon: <LoginOutlined />,
                parent: 'system',
              },
            },

            // Parent: Infra
            {
              name: 'infra',
              meta: {
                label: '基础设施',
                icon: <DatabaseOutlined />,
              },
            },
            {
              name: 'infra/file-config',
              list: '/infra/file-config',
              meta: {
                label: '文件配置',
                icon: <ToolOutlined />,
                parent: 'infra',
              },
            },
            {
              name: 'infra/file',
              list: '/infra/file',
              meta: {
                label: '文件列表',
                icon: <FileOutlined />,
                parent: 'infra',
              },
            },
            {
              name: 'infra/log',
              list: '/infra/log',
              meta: {
                label: '系统日志',
                icon: <FileTextOutlined />,
                parent: 'infra',
              },
            },
            {
              name: 'infra/codegen',
              list: '/infra/codegen',
              meta: {
                label: '代码生成',
                icon: <CodeOutlined />,
                parent: 'infra',
              },
            },
            {
              name: 'infra/job',
              list: '/infra/job',
              meta: {
                label: '定时任务',
                icon: <ScheduleOutlined />,
                parent: 'infra',
              },
            },

            // Parent: Mall
            {
              name: 'mall',
              meta: {
                label: '商城管理',
                icon: <ShopOutlined />,
              },
            },
            {
              name: 'mall/category',
              list: '/mall/category',
              meta: {
                label: '商品分类',
                icon: <AppstoreOutlined />,
                parent: 'mall',
              },
            },
            {
              name: 'mall/brand',
              list: '/mall/brand',
              meta: {
                label: '商品品牌',
                icon: <CopyrightOutlined />,
                parent: 'mall',
              },
            },
            {
              name: 'mall/property',
              list: '/mall/property',
              meta: {
                label: '规格管理',
                icon: <TagsOutlined />,
                parent: 'mall',
              },
            },
            {
              name: 'mall/spu',
              list: '/mall/spu',
              meta: {
                label: '商品列表',
                icon: <ShoppingOutlined />,
                parent: 'mall',
              },
            },
            {
              name: 'mall/order',
              list: '/mall/order',
              meta: {
                label: '订单管理',
                icon: <FileTextOutlined />,
                parent: 'mall',
              },
            },
            {
              name: 'mall/refund',
              list: '/mall/order-refund',
              meta: {
                label: '退款售后',
                icon: <ReloadOutlined />,
                parent: 'mall',
              },
            },
            {
              name: 'mall/coupon',
              list: '/mall/coupon',
              meta: {
                label: '优惠券管理',
                icon: <GiftOutlined />,
                parent: 'mall',
              },
            },

            // Parent: Member
            {
              name: 'member',
              meta: {
                label: '会员管理',
                icon: <TeamOutlined />,
              },
            },
            {
              name: 'member/user',
              list: '/member/user',
              meta: {
                label: '会员列表',
                icon: <UserOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/level',
              list: '/member/level',
              meta: {
                label: '会员等级',
                icon: <TrophyOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/tag',
              list: '/member/tag',
              meta: {
                label: '会员标签',
                icon: <TagsOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/sign-in-config',
              list: '/member/sign-in-config',
              meta: {
                label: '签到规则',
                icon: <ScheduleOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/sign-in-record',
              list: '/member/sign-in-record',
              meta: {
                label: '签到记录',
                icon: <HistoryOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/group',
              list: '/member/group',
              meta: {
                label: '会员分组',
                icon: <TeamOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/point-record',
              list: '/member/point-record',
              meta: {
                label: '积分明细',
                icon: <HistoryOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/balance-record',
              list: '/member/balance-record',
              meta: {
                label: '余额明细',
                icon: <WalletOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/address',
            },
            {
              name: 'member/config',
              list: '/member/config',
              meta: {
                label: '会员设置',
                icon: <SettingOutlined />,
                parent: 'member',
              },
            },
            {
              name: 'member/experience-record',
            },
            {
              name: 'member/level-record',
            },

            // Parent: Pay
            {
              name: 'pay',
              meta: {
                label: '支付中心',
                icon: <TransactionOutlined />,
              },
            },
            {
              name: 'pay/app',
              list: '/pay/app',
              meta: {
                label: '支付应用',
                icon: <SlidersOutlined />,
                parent: 'pay',
              },
            },
            {
              name: 'pay/order',
              list: '/pay/order',
              meta: {
                label: '支付订单',
                icon: <OrderedListOutlined />,
                parent: 'pay',
              },
            },
            {
              name: 'pay/refund',
              list: '/pay/refund',
              meta: {
                label: '退款订单',
                icon: <RollbackOutlined />,
                parent: 'pay',
              },
            },

            // Parent: CMS
            {
              name: 'cms',
              meta: {
                label: '内容管理',
                icon: <FileTextOutlined />,
              },
            },
            {
              name: 'cms/category',
              list: '/cms/category',
              meta: {
                label: '文章分类',
                icon: <AppstoreOutlined />,
                parent: 'cms',
              },
            },
            {
              name: 'cms/article',
              list: '/cms/article',
              meta: {
                label: '文章管理',
                icon: <FileTextOutlined />,
                parent: 'cms',
              },
            },
            {
              name: 'cms/tag',
              list: '/cms/tag',
              meta: {
                label: '文章标签',
                icon: <TagsOutlined />,
                parent: 'cms',
              },
            },
            {
              name: 'cms/comment',
              list: '/cms/comment',
              meta: {
                label: '评论管理',
                icon: <MessageOutlined />,
                parent: 'cms',
              },
            },
            {
              name: 'cms/banner',
              list: '/cms/banner',
              meta: {
                label: '轮播图管理',
                icon: <PictureOutlined />,
                parent: 'cms',
              },
            },

            // Parent: MP
            {
              name: 'mp',
              meta: {
                label: '公众号管理',
                icon: <WechatOutlined />,
              },
            },
            {
              name: 'mp/account',
              list: '/mp/account',
              meta: {
                label: '公众号账号',
                icon: <KeyOutlined />,
                parent: 'mp',
              },
            },
            {
              name: 'mp/material',
              list: '/mp/material',
              meta: {
                label: '素材管理',
                icon: <FileOutlined />,
                parent: 'mp',
              },
            },
            {
              name: 'mp/menu',
              list: '/mp/menu',
              meta: {
                label: '菜单管理',
                icon: <MenuOutlined />,
                parent: 'mp',
              },
            },
            {
              name: 'mp/auto-reply',
              list: '/mp/auto-reply',
              meta: {
                label: '自动回复',
                icon: <MessageOutlined />,
                parent: 'mp',
              },
            },
            {
              name: 'mp/user',
              list: '/mp/user',
              meta: {
                label: '粉丝管理',
                icon: <TeamOutlined />,
                parent: 'mp',
              },
            },
            {
              name: 'mp/tag',
              list: '/mp/tag',
              meta: {
                label: '标签管理',
                icon: <TagsOutlined />,
                parent: 'mp',
              },
            },
            {
              name: 'mp/message',
              list: '/mp/message',
              meta: {
                label: '消息记录',
                icon: <HistoryOutlined />,
                parent: 'mp',
              },
            },

            // 批次 F1 扩展模块资源（系统/基础设施/支付/商城）
            ...f1CoreResources,
            ...f1MallResources,

            // 批次 F2 扩展模块资源（工作流/报表大屏/AI大模型）
            ...f2BpmReportResources,
            ...f2AiResources,

            // 批次 F3 扩展模块资源（客户关系管理 CRM / 进销存 ERP）
            ...f3CrmResources,
            ...f3ErpResources,

            // 批次 F4 扩展模块资源（物联网 IoT / 即时通讯 IM）
            ...f4IotResources,
            ...f4ImResources,

            // 批次 F5 扩展模块资源（仓储管理 WMS / 制造执行 MES）
            ...f5WmsResources,
            ...f5MesResources,

            // 批次 F6 扩展模块资源（人力资源 HRM / 财务会计 FMS）
            ...f6HrmResources,
            ...f6FmsResources,

            // 批次 F7 扩展模块资源（协同办公 OA / 项目管理 PMS）
            ...f7OaResources,
            ...f7PmsResources,
          ]}
          options={{
            syncWithLocation: true,
            warnWhenUnsavedChanges: true,
          }}
        >
          {children}
        </Refine>
      </App>
    </ConfigProvider>
  );
};
