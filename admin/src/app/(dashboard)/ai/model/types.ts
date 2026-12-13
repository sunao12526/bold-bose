export type CommonStatus = 'ENABLE' | 'DISABLE';

export type AiPlatform =
  | 'OPENAI'
  | 'DEEPSEEK'
  | 'QWEN'
  | 'GEMINI'
  | 'ANTHROPIC'
  | 'MOCK';

export interface AiApiKeyRecord {
  id: number;
  name: string;
  apiKey: string;
  platform: AiPlatform;
  url?: string | null;
  status: CommonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SimpleAiApiKey {
  id: number;
  name: string;
  platform: AiPlatform;
}

export interface AiModelRecord {
  id: number;
  keyId: number;
  name: string;
  model: string;
  platform: AiPlatform;
  type: number; // 1=对话, 2=绘图, 3=向量
  sort: number;
  status: CommonStatus;
  temperature?: number | null;
  maxTokens?: number | null;
  maxContexts: number;
  createdAt: string;
  updatedAt: string;
}

export const AI_PLATFORM_OPTIONS: {
  label: string;
  value: AiPlatform;
  color: string;
}[] = [
  { label: 'OpenAI', value: 'OPENAI', color: 'green' },
  { label: 'DeepSeek', value: 'DEEPSEEK', color: 'blue' },
  { label: '通义千问 (Qwen)', value: 'QWEN', color: 'purple' },
  { label: 'Google Gemini', value: 'GEMINI', color: 'geekblue' },
  { label: 'Anthropic Claude', value: 'ANTHROPIC', color: 'orange' },
  { label: '本地模拟 (MOCK)', value: 'MOCK', color: 'default' },
];

export const MODEL_TYPE_OPTIONS: {
  label: string;
  value: number;
  color: string;
}[] = [
  { label: '对话模型 (CHAT)', value: 1, color: 'blue' },
  { label: '绘图模型 (IMAGE)', value: 2, color: 'magenta' },
  { label: '向量模型 (EMBEDDING)', value: 3, color: 'cyan' },
];

export const STATUS_OPTIONS: { label: string; value: CommonStatus }[] = [
  { label: '启用', value: 'ENABLE' },
  { label: '停用', value: 'DISABLE' },
];

export function getPlatformMeta(platform: string) {
  return (
    AI_PLATFORM_OPTIONS.find((item) => item.value === platform) || {
      label: platform,
      value: platform as AiPlatform,
      color: 'default',
    }
  );
}

export function getModelTypeMeta(type: number) {
  return (
    MODEL_TYPE_OPTIONS.find((item) => item.value === type) || {
      label: `未知(${type})`,
      value: type,
      color: 'default',
    }
  );
}
