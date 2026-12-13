'use client';

export const dynamic = "force-dynamic";

import React, { useState } from 'react';
import { Card, Tabs } from 'antd';
import { ApartmentOutlined, AppstoreOutlined, FormOutlined, NodeIndexOutlined } from '@ant-design/icons';
import { ModelTab } from './ModelTab';
import { FormTab } from './FormTab';
import { CategoryTab } from './CategoryTab';

type TabKey = 'model' | 'form' | 'category';

export default function BpmDefinitionPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('model');
  const [categoryVersion, setCategoryVersion] = useState(0);

  return (
    <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <ApartmentOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          流程定义与表单管理
        </h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          统一配置工作流分类、动态审批表单与多节点流程模型（支持审批/抄送节点、会签/或签、指定用户/角色/部门负责人及一键部署发布）。
        </p>
      </div>

      <Card variant="borderless" style={{ borderRadius: 8 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          destroyOnHidden={false}
          items={[
            {
              key: 'model',
              label: (
                <span>
                  <NodeIndexOutlined /> 流程模型与部署
                </span>
              ),
              children: <ModelTab active={activeTab === 'model'} categoryVersion={categoryVersion} />,
            },
            {
              key: 'form',
              label: (
                <span>
                  <FormOutlined /> 动态流程表单
                </span>
              ),
              children: <FormTab active={activeTab === 'form'} />,
            },
            {
              key: 'category',
              label: (
                <span>
                  <AppstoreOutlined /> 流程分类
                </span>
              ),
              children: (
                <CategoryTab
                  active={activeTab === 'category'}
                  onChanged={() => setCategoryVersion((v) => v + 1)}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
