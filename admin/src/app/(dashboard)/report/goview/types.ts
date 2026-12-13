export type GoViewStatus = 'ENABLE' | 'DISABLE';

export interface GoViewProjectRecord {
  id: number;
  name: string;
  picUrl?: string | null;
  content?: string | null;
  status: GoViewStatus;
  remark?: string | null;
  creatorId: number;
  createdAt: string;
  updatedAt: string;
}

export interface GoViewChartData {
  dimensions: string[];
  source: Record<string, any>[];
}

export const GOVIEW_STATUS_OPTIONS = [
  { label: '已发布', value: 'ENABLE' as const },
  { label: '未发布（草稿）', value: 'DISABLE' as const },
];

export const DEFAULT_GOVIEW_CONTENT = JSON.stringify(
  {
    editCanvasConfig: {
      width: 1920,
      height: 1080,
      background: '#0f172a',
      chartThemeColor: 'dark',
    },
    requestGlobalConfig: {
      requestOriginUrl: '/admin-api/report/go-view/data/order-summary?days=7',
      requestInterval: 30,
      requestIntervalUnit: 'second',
    },
    componentList: [
      {
        id: 'chart_order_trend',
        title: '近7日订单与会员趋势',
        chartType: 'BarLine',
        dataSource: { type: 'http', url: '/report/go-view/data/order-summary?days=7' },
      },
    ],
  },
  null,
  2,
);

export const SQL_PRESETS = [
  {
    label: 'GoView 大屏项目列表',
    sql: 'SELECT id, name, status, creator_id FROM report_go_view_projects ORDER BY id DESC',
  },
  {
    label: '报表文件清单',
    sql: 'SELECT id, name, status, created_at FROM report_files ORDER BY id DESC',
  },
  {
    label: '流程实例状态统计',
    sql: 'SELECT status, COUNT(*) AS instance_count FROM bpm_process_instances GROUP BY status ORDER BY status',
  },
  {
    label: '系统用户统计',
    sql: 'SELECT status, COUNT(*) AS user_count FROM system_users GROUP BY status',
  },
];
