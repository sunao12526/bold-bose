'use client';

import React from 'react';
import { Button, Card, Form, Input, Select, Space } from 'antd';
import type { FormInstance } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { SimpleRoleOption, SimpleUserOption } from './types';

interface Props {
  form: FormInstance;
  users: SimpleUserOption[];
  roles: SimpleRoleOption[];
}

export const NodeListEditor: React.FC<Props> = ({ form, users, roles }) => {
  const watchedNodes = Form.useWatch('nodes', form) || [];

  const userOptions = users.map((u) => ({
    label: `${u.nickname || u.username} (#${u.id})`,
    value: String(u.id),
  }));
  const roleOptions = roles.map((r) => ({
    label: `${r.name} (${r.code} #${r.id})`,
    value: String(r.id),
  }));

  return (
    <Form.List
      name="nodes"
      rules={[
        {
          validator: async (_, list) => {
            if (!list || list.length < 1) {
              return Promise.reject(new Error('至少配置一个流程节点'));
            }
          },
        },
      ]}
    >
      {(fields, { add, remove, move }, { errors }) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {fields.map(({ key, name, ...rest }, idx) => {
            const nodeType = watchedNodes[name]?.type || 'APPROVE';
            const assigneeType = watchedNodes[name]?.assigneeType || 'USER';
            return (
              <Card
                key={key}
                size="small"
                style={{ background: '#fafafa' }}
                title={`第 ${idx + 1} 步：${nodeType === 'CC' ? '抄送节点' : '审批节点'}`}
                extra={
                  <Space size={4}>
                    <Button type="text" size="small" icon={<ArrowUpOutlined />} disabled={idx === 0} onClick={() => move(idx, idx - 1)} />
                    <Button type="text" size="small" icon={<ArrowDownOutlined />} disabled={idx === fields.length - 1} onClick={() => move(idx, idx + 1)} />
                    <Button type="text" size="small" danger icon={<MinusCircleOutlined />} disabled={fields.length <= 1} onClick={() => remove(name)} />
                  </Space>
                }
              >
                <Space wrap align="start" style={{ width: '100%' }}>
                  <Form.Item {...rest} name={[name, 'nodeKey']} label="节点标识" rules={[{ required: true, message: '必填' }, { max: 64 }]} style={{ width: 150, marginBottom: 8 }}>
                    <Input placeholder="如 approve_1" />
                  </Form.Item>
                  <Form.Item {...rest} name={[name, 'name']} label="节点名称" rules={[{ required: true, message: '必填' }, { max: 100 }]} style={{ width: 170, marginBottom: 8 }}>
                    <Input placeholder="如 部门主管审批" />
                  </Form.Item>
                  <Form.Item {...rest} name={[name, 'type']} label="节点类型" initialValue="APPROVE" style={{ width: 120, marginBottom: 8 }}>
                    <Select options={[{ label: '审批节点', value: 'APPROVE' }, { label: '抄送节点', value: 'CC' }]} />
                  </Form.Item>
                  {nodeType === 'APPROVE' && (
                    <Form.Item {...rest} name={[name, 'approveType']} label="审批方式" initialValue="OR" style={{ width: 150, marginBottom: 8 }}>
                      <Select options={[{ label: '或签(任一通过)', value: 'OR' }, { label: '会签(全部通过)', value: 'AND' }]} />
                    </Form.Item>
                  )}
                </Space>
                <Space wrap align="start" style={{ width: '100%' }}>
                  <Form.Item {...rest} name={[name, 'assigneeType']} label="办理人类型" initialValue="USER" style={{ width: 170, marginBottom: 0 }}>
                    <Select
                      onChange={() => {
                        const list = form.getFieldValue('nodes') || [];
                        if (list[name]) {
                          const next = [...list];
                          next[name] = { ...next[name], assigneeIds: [] };
                          form.setFieldValue('nodes', next);
                        }
                      }}
                      options={[
                        { label: '指定用户', value: 'USER' },
                        { label: '指定角色', value: 'ROLE' },
                        { label: '部门负责人', value: 'DEPT_LEADER' },
                      ]}
                    />
                  </Form.Item>
                  {assigneeType !== 'DEPT_LEADER' && (
                    <Form.Item
                      {...rest}
                      name={[name, 'assigneeIds']}
                      label={assigneeType === 'ROLE' ? '指定角色（可搜索或输入 ID）' : '指定用户（可搜索或输入 ID）'}
                      rules={[{ required: true, message: '请至少选择一个办理人/角色' }]}
                      style={{ width: 460, marginBottom: 0 }}
                    >
                      <Select
                        mode="tags"
                        placeholder={assigneeType === 'ROLE' ? '请选择角色或输入角色 ID' : '请选择用户或输入用户 ID'}
                        optionFilterProp="label"
                        options={assigneeType === 'ROLE' ? roleOptions : userOptions}
                      />
                    </Form.Item>
                  )}
                </Space>
              </Card>
            );
          })}
          <Button
            type="dashed"
            block
            icon={<PlusOutlined />}
            onClick={() =>
              add({
                nodeKey: `node_${fields.length + 1}`,
                name: `审批节点 ${fields.length + 1}`,
                type: 'APPROVE',
                approveType: 'OR',
                assigneeType: 'USER',
                assigneeIds: [],
              })
            }
          >
            添加流程节点
          </Button>
          <Form.ErrorList errors={errors} />
        </div>
      )}
    </Form.List>
  );
};
