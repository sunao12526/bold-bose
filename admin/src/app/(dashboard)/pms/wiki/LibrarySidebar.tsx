'use client';

import React, { useMemo } from 'react';
import { Button, Card, Empty, Space, Tag, Tooltip, Tree, Typography } from 'antd';
import { BookOutlined, FolderOpenOutlined, PlusOutlined } from '@ant-design/icons';
import { PmsKnowledgeDoc, PmsKnowledgeLibrary, buildDocTree } from './types';

interface Props {
  libraries: PmsKnowledgeLibrary[];
  selectedLibraryId?: number;
  treeDocs: PmsKnowledgeDoc[];
  onSelectLibrary: (id?: number) => void;
  onCreateLibrary: () => void;
  onSelectDoc: (docId: number) => void;
}

export const LibrarySidebar: React.FC<Props> = ({
  libraries,
  selectedLibraryId,
  treeDocs,
  onSelectLibrary,
  onCreateLibrary,
  onSelectDoc,
}) => {
  const treeData = useMemo(() => buildDocTree(treeDocs), [treeDocs]);

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Card
        size="small"
        title={
          <Space>
            <BookOutlined />
            <span>知识库空间</span>
          </Space>
        }
        extra={
          <Button type="link" size="small" icon={<PlusOutlined />} onClick={onCreateLibrary}>
            新建
          </Button>
        }
      >
        <div
          onClick={() => onSelectLibrary(undefined)}
          style={{
            padding: '8px 10px',
            borderRadius: 6,
            cursor: 'pointer',
            marginBottom: 6,
            background: selectedLibraryId === undefined ? '#e6f4ff' : 'transparent',
            fontWeight: selectedLibraryId === undefined ? 600 : 400,
          }}
        >
          全部知识库空间 ({libraries.length})
        </div>

        {libraries.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无知识库空间" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {libraries.map((lib) => {
              const isSelected = selectedLibraryId === lib.id;
              return (
                <Tooltip key={lib.id} title={lib.description || '暂无说明'} placement="right">
                  <div
                    onClick={() => onSelectLibrary(lib.id)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isSelected ? '#e6f4ff' : 'transparent',
                    }}
                  >
                    <Typography.Text ellipsis strong={isSelected} style={{ maxWidth: 150 }}>
                      <FolderOpenOutlined style={{ marginRight: 6, color: '#1677ff' }} />
                      {lib.name}
                    </Typography.Text>
                    <Tag color={lib.isPublic ? 'green' : 'default'} style={{ marginInlineEnd: 0 }}>
                      {lib.isPublic ? '公开' : '内部'}
                    </Tag>
                  </div>
                </Tooltip>
              );
            })}
          </div>
        )}
      </Card>

      <Card size="small" title="空间文档目录树">
        {!selectedLibraryId ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="选择左侧某个知识库空间以展示层级目录"
          />
        ) : treeData.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前空间暂无文档" />
        ) : (
          <Tree
            showLine
            defaultExpandAll
            treeData={treeData}
            onSelect={(keys) => {
              const id = Number(keys[0]);
              if (id) onSelectDoc(id);
            }}
          />
        )}
      </Card>
    </Space>
  );
};
