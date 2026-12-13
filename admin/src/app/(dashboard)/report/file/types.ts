import * as XLSX from 'xlsx';

export type ReportFileStatus = 'ENABLE' | 'DISABLE';

export interface ReportFileRecord {
  id: number;
  name: string;
  content: string;
  remark?: string | null;
  status: ReportFileStatus;
  creatorId?: number | null;
  createdAt: string;
  updatedAt: string;
}

export const REPORT_FILE_STATUS_OPTIONS = [
  { label: '启用', value: 'ENABLE' as const },
  { label: '禁用', value: 'DISABLE' as const },
];

export const JSON_TABLE_TEMPLATE = JSON.stringify(
  {
    title: '月度经营汇总报表',
    subtitle: '单位：人民币（元）',
    columns: [
      { title: '部门', dataIndex: 'dept' },
      { title: '订单量', dataIndex: 'orders' },
      { title: '营收金额', dataIndex: 'revenue' },
      { title: '完成率', dataIndex: 'rate' },
    ],
    rows: [
      { dept: '华东区', orders: 320, revenue: 158400, rate: '106%' },
      { dept: '华南区', orders: 275, revenue: 132900, rate: '98%' },
      { dept: '华北区', orders: 198, revenue: 96200, rate: '92%' },
    ],
  },
  null,
  2,
);

export const HTML_REPORT_TEMPLATE = `<div style="font-family: sans-serif; padding: 20px;">
  <h2 style="text-align: center; margin-bottom: 12px;">季度业务分析打印报表</h2>
  <table border="1" cellspacing="0" cellpadding="8" style="width: 100%; border-collapse: collapse;">
    <thead>
      <tr style="background: #f0f5ff;"><th>指标名称</th><th>本期数值</th><th>环比变化</th></tr>
    </thead>
    <tbody>
      <tr><td>活跃会员数</td><td>12,480</td><td>+14.2%</td></tr>
      <tr><td>成交总额（元）</td><td>865,200.00</td><td>+9.8%</td></tr>
    </tbody>
  </table>
</div>`;

export interface ParsedTableTemplate {
  title?: string;
  subtitle?: string;
  columns: { title: string; dataIndex: string }[];
  rows: Record<string, any>[];
}

export function parseReportTableData(content: string): ParsedTableTemplate | null {
  try {
    const parsed = JSON.parse(content);
    if (parsed && Array.isArray(parsed.rows)) {
      const cols = Array.isArray(parsed.columns)
        ? parsed.columns.map((c: any) => ({
            title: String(c.title || c.dataIndex || ''),
            dataIndex: String(c.dataIndex || c.key || c.title || ''),
          }))
        : parsed.rows[0]
          ? Object.keys(parsed.rows[0]).map((k) => ({ title: k, dataIndex: k }))
          : [];
      return { title: parsed.title, subtitle: parsed.subtitle, columns: cols, rows: parsed.rows };
    }
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
      const cols = Object.keys(parsed[0]).map((k) => ({ title: k, dataIndex: k }));
      return { columns: cols, rows: parsed };
    }
  } catch {
    // 非 JSON 表格模板
  }
  return null;
}

export function downloadRawReportFile(record: Pick<ReportFileRecord, 'name' | 'content'>) {
  const trimmed = (record.content || '').trim();
  const isJson = trimmed.startsWith('{') || trimmed.startsWith('[');
  const isHtml = trimmed.startsWith('<');
  const ext = isJson ? 'json' : isHtml ? 'html' : 'txt';
  const mime = isJson ? 'application/json;charset=utf-8' : isHtml ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
  const blob = new Blob([record.content || ''], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = record.name.includes('.') ? record.name : `${record.name}.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportReportAsExcel(record: Pick<ReportFileRecord, 'name' | 'content'>): boolean {
  const tableData = parseReportTableData(record.content || '');
  const sheetRows = tableData
    ? tableData.rows.map((row) => {
        const mapped: Record<string, any> = {};
        for (const col of tableData.columns) {
          mapped[col.title] = row[col.dataIndex] ?? '';
        }
        return mapped;
      })
    : [{ 报表名称: record.name, 模板内容: record.content }];

  const ws = XLSX.utils.json_to_sheet(sheetRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '报表数据');
  const baseName = record.name.replace(/\.[^.]+$/, '');
  XLSX.writeFile(wb, `${baseName}.xlsx`);
  return Boolean(tableData);
}
