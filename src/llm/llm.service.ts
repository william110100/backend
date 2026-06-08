import {
  BadGatewayException,
  HttpException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LlmConfig } from '../config/config.types';
import type { LlmMessage } from './interfaces/llm.interface';
import { isRetryableStatus, toDomainError } from './llm.errors';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
}

type GeminiContent = { role: 'user' | 'model'; parts: Array<{ text: string }> };

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly cfg: LlmConfig;

  constructor(config: ConfigService) {
    this.cfg = config.getOrThrow<LlmConfig>('llm');
  }

  async generateResponse(
    history: LlmMessage[],
    systemPrompt: string,
  ): Promise<string> {
    const data = await this.requestWithRetry(
      this.endpoint('generateContent'),
      this.buildRequest(history, systemPrompt),
    );
    const text = this.extractText(data);
    if (!text) {
      throw new BadGatewayException(
        'The assistant returned an empty response.',
      );
    }
    return text;
  }

  async *generateResponseStream(
    history: LlmMessage[],
    systemPrompt: string,
  ): AsyncGenerator<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.cfg.timeoutMs);
    try {
      const res = await fetch(this.endpoint('streamGenerateContent', true), {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(this.buildRequest(history, systemPrompt)),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const { status, message } = await this.readError(res);
        this.logger.warn(
          `LLM stream failed (${this.describe(status, message)})`,
        );
        throw toDomainError(status);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newline: number;
        while ((newline = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          if (!line.startsWith('data:')) continue;
          const json = line.slice(5).trim();
          if (!json) continue;
          try {
            const text = this.extractText(JSON.parse(json) as GeminiResponse);
            if (text) yield text;
          } catch {}
        }
      }
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const timedOut = controller.signal.aborted;
      this.logger.warn(
        `LLM stream failed (${timedOut ? 'timeout' : 'network'})`,
      );
      throw toDomainError(undefined);
    } finally {
      clearTimeout(timer);
    }
  }

  private endpoint(action: string, sse = false): string {
    const url = `${this.cfg.baseUrl}/models/${this.cfg.model}:${action}`;
    return sse ? `${url}?alt=sse` : url;
  }

  private headers(): Record<string, string> {
    return {
      'x-goog-api-key': this.cfg.apiKey,
      'Content-Type': 'application/json',
    };
  }

  private buildRequest(
    history: LlmMessage[],
    systemPrompt: string,
  ): Record<string, unknown> {
    const contents: GeminiContent[] = history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    const body: Record<string, unknown> = { contents };
    if (systemPrompt?.trim()) {
      body.systemInstruction = { parts: [{ text: systemPrompt }] };
    }
    return body;
  }

  private extractText(data: GeminiResponse): string {
    return (data.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? '')
      .join('');
  }

  private async readError(
    res: Response,
  ): Promise<{ status: number; message?: string }> {
    let message: string | undefined;
    try {
      const data = (await res.json()) as { error?: { message?: string } };
      message = data?.error?.message;
    } catch {}
    return { status: res.status, message };
  }

  private async requestWithRetry(
    url: string,
    body: Record<string, unknown>,
  ): Promise<GeminiResponse> {
    for (let attempt = 0; ; attempt++) {
      let status: number | undefined;
      let upstream: string | undefined;
      let timedOut = false;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.cfg.timeoutMs);
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: this.headers(),
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        if (res.ok) return (await res.json()) as GeminiResponse;
        ({ status, message: upstream } = await this.readError(res));
      } catch {
        timedOut = controller.signal.aborted;
      } finally {
        clearTimeout(timer);
      }

      const effectiveStatus = timedOut ? undefined : status;
      const canRetry =
        isRetryableStatus(effectiveStatus) && attempt < this.cfg.maxRetries;
      const desc = timedOut ? 'timeout' : this.describe(status, upstream);

      if (!canRetry) {
        this.logger.warn(
          `LLM request failed (${desc}) — giving up after ${attempt + 1} attempt(s)`,
        );
        throw toDomainError(effectiveStatus);
      }

      const delay = this.backoffWithJitter(attempt);
      this.logger.warn(`LLM request failed (${desc}) — retrying in ${delay}ms`);
      await sleep(delay);
    }
  }

  private backoffWithJitter(attempt: number): number {
    const ceiling = this.cfg.backoffBaseMs * 2 ** attempt;
    return Math.floor(Math.random() * ceiling);
  }

  private describe(status: number | undefined, upstream?: string): string {
    const base = status ? `status=${status}` : 'network';
    return upstream ? `${base}: ${upstream.slice(0, 200)}` : base;
  }
}
