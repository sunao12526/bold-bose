'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Badge,
  Button,
  Calendar,
  Input,
  Popconfirm,
  Segmented,
  Space,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { Dayjs } from 'dayjs';
import {
  CalendarOutlined,
  DeleteOutlined,
  PlusOutlined,
  ReloadOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { formatDateTime, OaSchedule } from './types';
import { ScheduleModal } from './ScheduleModal';

interface Props {
  active: boolean;
}

export const ScheduleTab: React.FC<Props> = ({ active }) => {
  const { message } = App.useApp();
  const [items, setItems] = useState<OaSchedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/oa/schedule/my-list');
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error(err?.message || '获取个人日程失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (active) loadList();
  }, [active, loadList]);

  const handleDelete = async (id: number) => {
    try {
      await axiosInstance.delete(`/oa/schedule/${id}`);
      message.success('日程已删除');
      loadList();
    } catch (err: any) {
      message.error(err?.message || '删除日程失败');
    }
  };

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(kw) ||
        (item.location || '').toLowerCase().includes(kw) ||
        (item.content || '').toLowerCase().includes(kw),
    );
  }, [items, keyword]);

  const columns: ColumnsType<OaSchedule> = [
    {
      title: '日程主题',
      dataIndex: 'title',
      width: 220,
      render: (text: string, record) => (
        <Space size={6}>
          {record.allDay && <Tag color="cyan">全天</Tag>}
          <span>{text}</span>
        </Space>
      ),
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      width: 160,
      render: (v: string, r) => formatDateTime(v, r.allDay ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm'),
    },
    {
      title: '结束时间',
      dataIndex: 'endTime',
      width: 160,
      render: (v: string, r) => formatDateTime(v, r.allDay ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm'),
    },
    { title: '地点', dataIndex: 'location', width: 150, render: (v: string | null) => v || '-' },
    { title: '备注内容', dataIndex: 'content', ellipsis: true, render: (v: string | null) => v || '-' },
    {
      title: '操作',
      key: 'action',
      width: 90,
      render: (_, record) => (
        <Popconfirm title="确定删除该个人日程？" onConfirm={() => handleDelete(record.id)}>
          <Button type="link" size="small" danger icon={<DeleteOutlined />}>
            删除
          </Button>
        </Popconfirm>
      ),
    },
  ];

  const cellRender = (current: Dayjs, info: { type: string }) => {
    if (info.type !== 'date') return null;
    const dayStart = current.startOf('day');
    const dayEnd = current.endOf('day');
    const daySchedules = items.filter((s) => {
      const st = dayjs(s.startTime);
      const et = dayjs(s.endTime);
      return st.isBefore(dayEnd) && et.isAfter(dayStart);
    });
    if (daySchedules.length === 0) return null;
    return (
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {daySchedules.slice(0, 3).map((s) => (
          <li key={s.id} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <Badge status={s.allDay ? 'processing' : 'success'} text={s.title} />
          </li>
        ))}
        {daySchedules.length > 3 && (
          <li style={{ color: '#8c8c8c', fontSize: 12 }}>+{daySchedules.length - 3} 项日程</li>
        )}
      </ul>
    );
  };

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Segmented
            value={viewMode}
            onChange={(val) => setViewMode(val as 'list' | 'calendar')}
            options={[
              { value: 'list', label: '列表视图', icon: <UnorderedListOutlined /> },
              { value: 'calendar', label: '月历视图', icon: <CalendarOutlined /> },
            ]}
          />
          {viewMode === 'list' && (
            <Input
              allowClear
              placeholder="搜索日程主题/地点/备注"
              style={{ width: 240 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          )}
          <Button icon={<ReloadOutlined />} onClick={loadList}>
            刷新
          </Button>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setSelectedDate(dayjs());
            setModalOpen(true);
          }}
        >
          新建日程
        </Button>
      </Space>

      {viewMode === 'list' ? (
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={filtered}
          scroll={{ x: 820 }}
          pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条日程` }}
        />
      ) : (
        <Calendar
          cellRender={cellRender}
          onSelect={(date, info) => {
            if (info.source === 'date') {
              setSelectedDate(date);
              setModalOpen(true);
            }
          }}
        />
      )}

      <ScheduleModal
        open={modalOpen}
        defaultDate={selectedDate}
        onClose={() => setModalOpen(false)}
        onSuccess={loadList}
      />
    </div>
  );
};
