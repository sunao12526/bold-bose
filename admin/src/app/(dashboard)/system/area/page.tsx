'use client';

export const dynamic = "force-dynamic";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Cascader,
  Col,
  Descriptions,
  Input,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  EnvironmentOutlined,
  GlobalOutlined,
  NodeCollapseOutlined,
  NodeExpandOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';

interface AreaNode {
  id: number;
  name: string;
  children?: AreaNode[];
}

interface AreaRow extends AreaNode {
  level: number;
  fullPath: string;
  childCount: number;
  children?: AreaRow[];
}

interface AreaIndexEntry {
  id: number;
  name: string;
  level: number;
  fullPath: string;
  childCount: number;
}

const LEVEL_LABELS: Record<number, { text: string; color: string }> = {
  1: { text: '省级 / 直辖市', color: 'blue' },
  2: { text: '地市 / 辖区', color: 'cyan' },
  3: { text: '区 / 县', color: 'green' },
};

function enrichAreaTree(
  nodes: AreaNode[],
  level = 1,
  parents: string[] = [],
): AreaRow[] {
  return nodes.map((node) => {
    const pathParts = [...parents, node.name];
    const children =
      node.children && node.children.length > 0
        ? enrichAreaTree(node.children, level + 1, pathParts)
        : undefined;
    return {
      id: node.id,
      name: node.name,
      level,
      fullPath: pathParts.join(' / '),
      childCount: node.children?.length || 0,
      children,
    };
  });
}

function buildFlatIndex(rows: AreaRow[], acc: Map<number, AreaIndexEntry>) {
  for (const row of rows) {
    acc.set(row.id, {
      id: row.id,
      name: row.name,
      level: row.level,
      fullPath: row.fullPath,
      childCount: row.childCount,
    });
    if (row.children) {
      buildFlatIndex(row.children, acc);
    }
  }
}

function filterAreaTree(rows: AreaRow[], keyword: string): AreaRow[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;

  const result: AreaRow[] = [];
  for (const row of rows) {
    const matchedChildren = row.children ? filterAreaTree(row.children, kw) : [];
    const selfMatched =
      row.name.toLowerCase().includes(kw) ||
      String(row.id).includes(kw) ||
      row.fullPath.toLowerCase().includes(kw);

    if (selfMatched || matchedChildren.length > 0) {
      result.push({
        ...row,
        children: matchedChildren.length > 0 ? matchedChildren : undefined,
      });
    }
  }
  return result;
}

function collectExpandableIds(rows: AreaRow[]): number[] {
  const keys: number[] = [];
  const walk = (list: AreaRow[]) => {
    for (const r of list) {
      if (r.children && r.children.length > 0) {
        keys.push(r.id);
        walk(r.children);
      }
    }
  };
  walk(rows);
  return keys;
}

export default function AreaPage() {
  const [treeLoading, setTreeLoading] = useState(false);
  const [rawTree, setRawTree] = useState<AreaNode[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [expandedRowKeys, setExpandedRowKeys] = useState<React.Key[]>([]);

  // IP 查询状态
  const [ipInput, setIpInput] = useState('');
  const [ipLoading, setIpLoading] = useState(false);
  const [ipResult, setIpResult] = useState<{ ip: string; area: string } | null>(null);

  // 编码 / 级联查询状态
  const [areaIdInput, setAreaIdInput] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<AreaIndexEntry | null>(null);
  const [idNotFound, setIdNotFound] = useState(false);

  const enrichedTree = useMemo(() => enrichAreaTree(rawTree), [rawTree]);

  const flatIndex = useMemo(() => {
    const map = new Map<number, AreaIndexEntry>();
    buildFlatIndex(enrichedTree, map);
    return map;
  }, [enrichedTree]);

  const filteredTree = useMemo(
    () => filterAreaTree(enrichedTree, searchKeyword),
    [enrichedTree, searchKeyword],
  );

  const stats = useMemo(() => {
    let level1 = 0;
    let level2 = 0;
    let level3 = 0;
    flatIndex.forEach((entry) => {
      if (entry.level === 1) level1 += 1;
      else if (entry.level === 2) level2 += 1;
      else level3 += 1;
    });
    return { total: flatIndex.size, level1, level2, level3 };
  }, [flatIndex]);

  const fetchTree = useCallback(async () => {
    setTreeLoading(true);
    try {
      const res = await axiosInstance.get<AreaNode[]>('/system/area/tree');
      setRawTree(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '获取行政区划树失败');
    } finally {
      setTreeLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  // 当用户输入搜索词时自动展开匹配的父节点
  useEffect(() => {
    if (searchKeyword.trim()) {
      setExpandedRowKeys(collectExpandableIds(filteredTree));
    }
  }, [searchKeyword, filteredTree]);

  const handleQueryIp = async (targetIp?: string) => {
    const ip = (targetIp ?? ipInput).trim();
    if (!ip) {
      message.warning('请输入要查询的 IP 地址');
      return;
    }
    if (targetIp) setIpInput(targetIp);
    setIpLoading(true);
    try {
      const res = await axiosInstance.get<{ ip: string; area: string }>(
        '/system/area/get-by-ip',
        { params: { ip } },
      );
      setIpResult(res.data);
    } catch (err: any) {
      message.error(err?.message || 'IP 归属地查询失败');
    } finally {
      setIpLoading(false);
    }
  };

  const handleQueryById = () => {
    const numId = Number(areaIdInput.trim());
    if (!areaIdInput.trim() || Number.isNaN(numId)) {
      message.warning('请输入有效的行政区划编码（数字）');
      return;
    }
    const found = flatIndex.get(numId) || null;
    setSelectedEntry(found);
    setIdNotFound(!found);
  };

  const handleCascaderChange = (values: (string | number)[]) => {
    if (!values || values.length === 0) {
      setSelectedEntry(null);
      setIdNotFound(false);
      return;
    }
    const lastId = Number(values[values.length - 1]);
    setAreaIdInput(String(lastId));
    const found = flatIndex.get(lastId) || null;
    setSelectedEntry(found);
    setIdNotFound(!found);
  };

  const columns: ColumnsType<AreaRow> = [
    {
      title: '行政区划名称',
      dataIndex: 'name',
      width: 240,
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: '行政区划代码',
      dataIndex: 'id',
      width: 150,
      render: (id: number) => (
        <Typography.Text copyable code>
          {id}
        </Typography.Text>
      ),
    },
    {
      title: '层级',
      dataIndex: 'level',
      width: 140,
      render: (level: number) => {
        const meta = LEVEL_LABELS[level] || { text: `${level} 级`, color: 'default' };
        return <Tag color={meta.color}>{meta.text}</Tag>;
      },
    },
    {
      title: '完整路径',
      dataIndex: 'fullPath',
      ellipsis: true,
    },
    {
      title: '下级节点数',
      dataIndex: 'childCount',
      width: 120,
      render: (count: number) => (count > 0 ? <Tag color="geekblue">{count} 个</Tag> : '-'),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <GlobalOutlined />
                <span>IP 归属地查询</span>
              </Space>
            }
            style={{ height: '100%' }}
          >
            <Space.Compact style={{ width: '100%', marginBottom: 12 }}>
              <Input
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
                onPressEnter={() => handleQueryIp()}
                placeholder="请输入 IPv4 地址，例如：114.114.114.114"
                allowClear
              />
              <Button
                type="primary"
                icon={<SearchOutlined />}
                loading={ipLoading}
                onClick={() => handleQueryIp()}
              >
                查询归属地
              </Button>
            </Space.Compact>

            <div style={{ marginBottom: 12 }}>
              <Space size={6} wrap>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  示例 IP：
                </Typography.Text>
                {['127.0.0.1', '114.114.114.114', '223.5.5.5'].map((sample) => (
                  <Tag
                    key={sample}
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleQueryIp(sample)}
                  >
                    {sample}
                  </Tag>
                ))}
              </Space>
            </div>

            {ipResult ? (
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label="查询 IP">
                  <Typography.Text code>{ipResult.ip}</Typography.Text>
                </Descriptions.Item>
                <Descriptions.Item label="归属地区">
                  <Tag color="blue" icon={<EnvironmentOutlined />}>
                    {ipResult.area}
                  </Tag>
                </Descriptions.Item>
              </Descriptions>
            ) : (
              <Alert
                type="info"
                showIcon
                message="输入任意 IPv4 地址即可调用后端 IP 解析库实时查询归属地。"
              />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <EnvironmentOutlined />
                <span>行政区划编码查询 & 级联定位</span>
              </Space>
            }
            style={{ height: '100%' }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size={12}>
              <Space.Compact style={{ width: '100%' }}>
                <Input
                  value={areaIdInput}
                  onChange={(e) => setAreaIdInput(e.target.value)}
                  onPressEnter={handleQueryById}
                  placeholder="输入行政区划编码（如 110105 / 310000）"
                  allowClear
                />
                <Button type="primary" icon={<SearchOutlined />} onClick={handleQueryById}>
                  按编码查询
                </Button>
              </Space.Compact>

              <Cascader
                style={{ width: '100%' }}
                options={rawTree}
                fieldNames={{ label: 'name', value: 'id', children: 'children' }}
                placeholder="或通过省市区级联选择快速定位"
                changeOnSelect
                showSearch={{
                  filter: (inputValue, path) =>
                    path.some(
                      (option) =>
                        String(option.name).toLowerCase().includes(inputValue.toLowerCase()) ||
                        String(option.id).includes(inputValue),
                    ),
                }}
                onChange={handleCascaderChange}
              />

              {idNotFound && (
                <Alert
                  type="warning"
                  showIcon
                  message={`未在行政区划树中找到编码「${areaIdInput}」对应的节点`}
                />
              )}

              {selectedEntry && (
                <Descriptions bordered size="small" column={2}>
                  <Descriptions.Item label="区域编码">
                    <Typography.Text copyable code>
                      {selectedEntry.id}
                    </Typography.Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="区域名称">{selectedEntry.name}</Descriptions.Item>
                  <Descriptions.Item label="完整路径" span={2}>
                    {selectedEntry.fullPath}
                  </Descriptions.Item>
                </Descriptions>
              )}
            </Space>
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="行政区划总节点" value={stats.total} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="省级 / 直辖市" value={stats.level1} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="地市 / 辖区" value={stats.level2} valueStyle={{ color: '#13c2c2' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="三级区县" value={stats.level3} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
      </Row>

      <Card
        title="全国行政区划树"
        extra={
          <Space wrap>
            <Input
              placeholder="搜索地区名称或区划代码"
              prefix={<SearchOutlined />}
              allowClear
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              style={{ width: 220 }}
            />
            <Button
              icon={<NodeExpandOutlined />}
              onClick={() => setExpandedRowKeys(collectExpandableIds(filteredTree))}
            >
              全部展开
            </Button>
            <Button
              icon={<NodeCollapseOutlined />}
              onClick={() => setExpandedRowKeys([])}
            >
              全部折叠
            </Button>
            <Button icon={<ReloadOutlined />} onClick={fetchTree}>
              刷新
            </Button>
          </Space>
        }
      >
        <Table<AreaRow>
          rowKey="id"
          loading={treeLoading}
          columns={columns}
          dataSource={filteredTree}
          expandable={{
            expandedRowKeys,
            onExpandedRowsChange: (keys) => setExpandedRowKeys([...keys]),
          }}
          pagination={false}
          scroll={{ x: 800, y: 560 }}
        />
      </Card>
    </div>
  );
}
