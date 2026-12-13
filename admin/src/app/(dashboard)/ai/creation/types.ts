export interface SimpleAiModel {
  id: number;
  name: string;
  model: string;
  platform: string;
  type: number;
}

export interface AiWriteRecord {
  id: number;
  userId: number;
  type: number; // 1=撰写, 2=回复
  platform?: string | null;
  modelId?: number | null;
  model?: string | null;
  prompt: string;
  generatedContent?: string | null;
  originalContent?: string | null;
  length?: number | null;
  format?: number | null;
  tone?: number | null;
  language?: number | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface AiImageRecord {
  id: number;
  userId: number;
  platform?: string | null;
  modelId?: number | null;
  model?: string | null;
  prompt: string;
  width: number;
  height: number;
  status: number; // 10=生成中, 20=成功, 30=失败
  finishTime?: string | null;
  errorMessage?: string | null;
  picUrl?: string | null;
  publicStatus: boolean;
  options?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export const WRITE_TYPE_OPTIONS = [
  { label: '文案撰写', value: 1 },
  { label: '智能回复', value: 2 },
];

export const WRITE_LENGTH_OPTIONS = [
  { label: '不限篇幅', value: 1 },
  { label: '简短精炼', value: 2 },
  { label: '适中详略', value: 3 },
  { label: '深入详尽', value: 4 },
];

export const WRITE_FORMAT_OPTIONS = [
  { label: '文章段落', value: 1 },
  { label: '结构化大纲', value: 2 },
  { label: '商务邮件', value: 3 },
  { label: '社媒文案', value: 4 },
  { label: '分析报告', value: 5 },
];

export const WRITE_TONE_OPTIONS = [
  { label: '专业严谨', value: 1 },
  { label: '正式礼貌', value: 2 },
  { label: '轻松友好', value: 3 },
  { label: '风趣幽默', value: 4 },
  { label: '热情鼓舞', value: 5 },
];

export const WRITE_LANGUAGE_OPTIONS = [
  { label: '简体中文', value: 1 },
  { label: 'English', value: 2 },
  { label: '繁體中文', value: 3 },
  { label: '日本語', value: 4 },
];

export const IMAGE_STATUS_MAP: Record<number, { label: string; color: string }> = {
  10: { label: '生成中', color: 'processing' },
  20: { label: '生成成功', color: 'success' },
  30: { label: '生成失败', color: 'error' },
};

export const IMAGE_SIZE_PRESETS = [
  { label: '1:1 方形 (1024×1024)', width: 1024, height: 1024 },
  { label: '1:1 标准 (512×512)', width: 512, height: 512 },
  { label: '16:9 横屏 (1280×720)', width: 1280, height: 720 },
  { label: '9:16 竖屏 (720×1280)', width: 720, height: 1280 },
];
