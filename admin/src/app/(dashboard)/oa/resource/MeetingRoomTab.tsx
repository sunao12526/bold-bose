'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Card, Popconfirm, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CalendarOutlined, PlusOutlined, ReloadOutlined, StopOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import {
  formatDateTime,
  getUserDisplay,
  OaMeetingRoom,
  OaMeetingRoomBooking,
  SimpleUser,
} from './types';
import { BookMeetingRoomModal, CreateMeetingRoomModal } from './MeetingRoomModals';

interface Props {
  active: boolean;
  users: SimpleUser[];
  userMap: Record<number, SimpleUser>;
  onDataChanged: () => void;
}

export const MeetingRoomTab: React.FC<Props> = ({ active, users, userMap, onDataChanged }) => {
  const { message } = App.useApp();
  const [rooms, setRooms] = useState<OaMeetingRoom[]>([]);
  const [bookings, setBookings] = useState<OaMeetingRoomBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterRoomId, setFilterRoomId] = useState<number | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [bookRoomId, setBookRoomId] = useState<number | undefined>(undefined);

  const loadData = useCallback(
    async (roomId = filterRoomId) => {
      setLoading(true);
      try {
        const [roomRes, bookRes] = await Promise.all([
          axiosInstance.get('/oa/meeting-room/list'),
          axiosInstance.get('/oa/meeting-room/booking/list', {
            params: roomId !== undefined ? { roomId } : undefined,
          }),
        ]);
        setRooms(Array.isArray(roomRes.data) ? roomRes.data : []);
        setBookings(Array.isArray(bookRes.data) ? bookRes.data : []);
      } catch (err: any) {
        message.error(err?.message || '获取会议室及预定数据失败');
      } finally {
        setLoading(false);
      }
    },
    [filterRoomId, message],
  );

  useEffect(() => {
    if (active) loadData(filterRoomId);
  }, [active, filterRoomId, loadData]);

  const roomMap = useMemo(() => {
    const map: Record<number, OaMeetingRoom> = {};
    rooms.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [rooms]);

  const handleCancelBooking = async (id: number) => {
    try {
      await axiosInstance.put(`/oa/meeting-room/booking/${id}/cancel`);
      message.success('会议室预定已取消');
      loadData(filterRoomId);
      onDataChanged();
    } catch (err: any) {
      message.error(err?.message || '取消预定失败');
    }
  };

  const roomCols: ColumnsType<OaMeetingRoom> = [
    { title: '会议室名称', dataIndex: 'name', width: 180 },
    { title: '位置', dataIndex: 'location', width: 160, render: (v) => v || '-' },
    { title: '容纳人数', dataIndex: 'capacity', width: 100, render: (v: number) => `${v} 人` },
    { title: '配套设备', dataIndex: 'equipment', ellipsis: true, render: (v) => v || '-' },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s) => <Tag color={s === 'ENABLE' ? 'green' : 'default'}>{s === 'ENABLE' ? '启用' : '停用'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, r) => (
        <Button
          type="link"
          size="small"
          icon={<CalendarOutlined />}
          disabled={r.status !== 'ENABLE'}
          onClick={() => {
            setBookRoomId(r.id);
            setBookOpen(true);
          }}
        >
          立即预定
        </Button>
      ),
    },
  ];

  const bookingCols: ColumnsType<OaMeetingRoomBooking> = [
    { title: '会议室', dataIndex: 'roomId', width: 150, render: (id: number) => roomMap[id]?.name || `会议室 #${id}` },
    { title: '会议主题', dataIndex: 'subject', ellipsis: true },
    {
      title: '会议时段',
      key: 'range',
      width: 280,
      render: (_, r) => `${formatDateTime(r.startTime)} ~ ${formatDateTime(r.endTime, 'MM-DD HH:mm')}`,
    },
    { title: '预定人', dataIndex: 'userId', width: 130, render: (id: number) => getUserDisplay(id, userMap) },
    {
      title: '参会人',
      dataIndex: 'attendees',
      width: 100,
      render: (list: number[] | null) => (Array.isArray(list) && list.length > 0 ? `${list.length} 人` : '-'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 96,
      render: (s: number) => <Tag color={s === 1 ? 'blue' : 'default'}>{s === 1 ? '已预定' : '已取消'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 110,
      render: (_, r) =>
        r.status === 1 ? (
          <Popconfirm title="确定取消该会议室预定？" onConfirm={() => handleCancelBooking(r.id)}>
            <Button type="link" size="small" danger icon={<StopOutlined />}>
              取消预定
            </Button>
          </Popconfirm>
        ) : (
          <span style={{ color: '#bfbfbf' }}>-</span>
        ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        size="small"
        title="会议室资源台账"
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => loadData(filterRoomId)}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>新增会议室</Button>
          </Space>
        }
      >
        <Table rowKey="id" size="small" loading={loading} columns={roomCols} dataSource={rooms} scroll={{ x: 760 }} pagination={{ pageSize: 5 }} />
      </Card>

      <Card
        size="small"
        title="会议室预定记录"
        extra={
          <Space wrap>
            <Select
              allowClear
              placeholder="按会议室筛选"
              style={{ width: 200 }}
              value={filterRoomId}
              onChange={(v) => setFilterRoomId(v)}
              options={rooms.map((r) => ({ value: r.id, label: r.name }))}
            />
            <Button type="primary" icon={<CalendarOutlined />} onClick={() => { setBookRoomId(undefined); setBookOpen(true); }}>
              新建预定
            </Button>
          </Space>
        }
      >
        <Table rowKey="id" size="small" loading={loading} columns={bookingCols} dataSource={bookings} scroll={{ x: 960 }} pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条记录` }} />
      </Card>

      <CreateMeetingRoomModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={() => { loadData(filterRoomId); onDataChanged(); }} />
      <BookMeetingRoomModal open={bookOpen} rooms={rooms} users={users} defaultRoomId={bookRoomId} onClose={() => setBookOpen(false)} onSuccess={() => { loadData(filterRoomId); onDataChanged(); }} />
    </Space>
  );
};
