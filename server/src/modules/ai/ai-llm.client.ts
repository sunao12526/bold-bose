import { BadRequestException, Injectable } from '@nestjs/common';

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmChatOptions {
  platform: string;
  apiKey: string;
  baseUrl?: string | null;
  model: string;
  messages: LlmChatMessage[];
  temperature?: number | null;
  maxTokens?: number | null;
}

export interface LlmImageOptions {
  platform: string;
  apiKey: string;
  baseUrl?: string | null;
  model: string;
  prompt: string;
  width?: number;
  height?: number;
}

const DEFAULT_PLATFORM_BASE_URLS: Record<string, string> = {
  OPENAI: 'https://api.openai.com/v1',
  DEEPSEEK: 'https://api.deepseek.com/v1',
  QWEN: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  GEMINI: 'https://generativelanguage.googleapis.com/v1beta/openai',
  ANTHROPIC: 'https://api.anthropic.com/v1',
  MOCK: 'mock://localhost',
};

@Injectable()
export class AiLlmClient {
  resolveBaseUrl(platform: string, customUrl?: string | null): string {
    if (customUrl && customUrl.trim()) {
      return customUrl.trim().replace(/\/+$/, '');
    }
    const upper = (platform || 'OPENAI').toUpperCase();
    return (
      DEFAULT_PLATFORM_BASE_URLS[upper] || DEFAULT_PLATFORM_BASE_URLS.OPENAI
    );
  }

  isMockMode(platform: string, apiKey: string): boolean {
    return (
      (platform || '').toUpperCase() === 'MOCK' ||
      (apiKey || '').trim().toLowerCase() === 'mock'
    );
  }

  private buildMockReply(opts: LlmChatOptions): string {
    const lastUser =
      [...opts.messages].reverse().find((m) => m.role === 'user')?.content || '';
    const hasKnowledgeContext = opts.messages.some(
      (m) => m.role === 'system' && m.content.includes('【参考知识库片段】'),
    );
    const prefix = `[MOCK:${opts.model}]`;
    if (hasKnowledgeContext) {
      return `${prefix} 已结合检索到的知识库参考内容为您解答：“${lastUser.slice(0, 120)}”。`;
    }
    return `${prefix} 收到您的问题：“${lastUser.slice(0, 120)}”。当前为 MOCK 模拟模型响应，可用于本地联调与自动化验证。`;
  }

  async chatCompletion(opts: LlmChatOptions): Promise<string> {
    if (this.isMockMode(opts.platform, opts.apiKey)) {
      return this.buildMockReply(opts);
    }

    const baseUrl = this.resolveBaseUrl(opts.platform, opts.baseUrl);
    const body: Record<string, any> = {
      model: opts.model,
      messages: opts.messages,
      stream: false,
    };
    if (opts.temperature !== undefined && opts.temperature !== null) {
      body.temperature = opts.temperature;
    }
    if (opts.maxTokens !== undefined && opts.maxTokens !== null) {
      body.max_tokens = opts.maxTokens;
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opts.apiKey}`,
        },
        body: JSON.stringify(body),
      });
    } catch (err: any) {
      throw new BadRequestException(
        `调用模型 [${opts.platform}/${opts.model}] 网络失败: ${err?.message || err}`,
      );
    }

    const rawText = await response.text();
    if (!response.ok) {
      throw new BadRequestException(
        `模型 [${opts.platform}/${opts.model}] 返回错误 (${response.status}): ${rawText.slice(0, 300)}`,
      );
    }

    let json: any;
    try {
      json = JSON.parse(rawText);
    } catch {
      throw new BadRequestException('模型响应不是合法 JSON 格式');
    }

    const content = json?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      throw new BadRequestException('模型响应缺少 choices[0].message.content');
    }
    return content;
  }

  async chatCompletionStream(
    opts: LlmChatOptions,
    onChunk: (text: string) => void,
  ): Promise<string> {
    if (this.isMockMode(opts.platform, opts.apiKey)) {
      const full = this.buildMockReply(opts);
      const chunkSize = 8;
      for (let i = 0; i < full.length; i += chunkSize) {
        onChunk(full.slice(i, i + chunkSize));
      }
      return full;
    }

    const baseUrl = this.resolveBaseUrl(opts.platform, opts.baseUrl);
    const body: Record<string, any> = {
      model: opts.model,
      messages: opts.messages,
      stream: true,
    };
    if (opts.temperature !== undefined && opts.temperature !== null) {
      body.temperature = opts.temperature;
    }
    if (opts.maxTokens !== undefined && opts.maxTokens !== null) {
      body.max_tokens = opts.maxTokens;
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opts.apiKey}`,
        },
        body: JSON.stringify(body),
      });
    } catch (err: any) {
      throw new BadRequestException(
        `流式调用模型 [${opts.platform}/${opts.model}] 网络失败: ${err?.message || err}`,
      );
    }

    if (!response.ok || !response.body) {
      const errText = await response.text().catch(() => '');
      throw new BadRequestException(
        `模型流式请求失败 (${response.status}): ${errText.slice(0, 300)}`,
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const parsed = JSON.parse(payload);
          const delta = parsed?.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            fullContent += delta;
            onChunk(delta);
          }
        } catch {
          // 忽略非 JSON SSE 行
        }
      }
    }

    return fullContent;
  }

  async generateImage(opts: LlmImageOptions): Promise<string> {
    if (this.isMockMode(opts.platform, opts.apiKey)) {
      const width = opts.width || 1024;
      const height = opts.height || 1024;
      const label = encodeURIComponent(opts.prompt.slice(0, 32) || 'AI Image');
      return `https://placehold.co/${width}x${height}/png?text=${label}`;
    }

    const baseUrl = this.resolveBaseUrl(opts.platform, opts.baseUrl);
    const size = `${opts.width || 1024}x${opts.height || 1024}`;

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opts.apiKey}`,
        },
        body: JSON.stringify({
          model: opts.model,
          prompt: opts.prompt,
          n: 1,
          size,
        }),
      });
    } catch (err: any) {
      throw new BadRequestException(
        `调用绘图模型 [${opts.platform}/${opts.model}] 网络失败: ${err?.message || err}`,
      );
    }

    const rawText = await response.text();
    if (!response.ok) {
      throw new BadRequestException(
        `绘图模型返回错误 (${response.status}): ${rawText.slice(0, 300)}`,
      );
    }

    let json: any;
    try {
      json = JSON.parse(rawText);
    } catch {
      throw new BadRequestException('绘图接口响应不是合法 JSON 格式');
    }

    const url = json?.data?.[0]?.url;
    if (typeof url === 'string' && url.length > 0) {
      return url;
    }
    const b64 = json?.data?.[0]?.b64_json;
    if (typeof b64 === 'string' && b64.length > 0) {
      return `data:image/png;base64,${b64}`;
    }
    throw new BadRequestException('绘图接口未返回图片 URL 或 base64 数据');
  }
}
