import { ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ConversationsService } from '../conversations/conversations.service';
import { ProjectsService } from '../projects/projects.service';
import { MessagesService } from '../messages/messages.service';
import { LlmService } from '../llm/llm.service';
import { RedisService } from '../redis/redis.service';
import { conversationLockKey } from '../redis/redis.constants';
import { truncate } from '../common/utils/text';
import type { ConversationDocument } from '../conversations/schemas/conversation.schema';
import type { MessageDocument } from '../messages/schemas/message.schema';

const CONVERSATION_LOCK_TTL_MS = 120_000;

export interface SendMessageResult {
  conversation: ConversationDocument;
  userMessage: MessageDocument;
  assistantMessage: MessageDocument;
}

export type ChatStreamFrame =
  | { type: 'user'; message: unknown }
  | { type: 'token'; value: string }
  | { type: 'done'; message: unknown; conversation: unknown }
  | { type: 'error'; message: string };

@Injectable()
export class ChatService {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly projects: ProjectsService,
    private readonly messages: MessagesService,
    private readonly llm: LlmService,
    private readonly redis: RedisService,
  ) {}

  private async lockConversation(
    conversationId: string,
  ): Promise<{ key: string; token: string }> {
    const key = conversationLockKey(conversationId);
    const token = randomUUID();
    const acquired = await this.redis.acquireLock(
      key,
      token,
      CONVERSATION_LOCK_TTL_MS,
    );
    if (!acquired) {
      throw new ConflictException(
        'A message is already being processed for this conversation.',
      );
    }
    return { key, token };
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    content: string,
  ): Promise<SendMessageResult> {
    const conversation = await this.conversations.findOne(
      userId,
      conversationId,
    );
    const project = await this.projects.findOne(
      userId,
      String(conversation.project_id),
    );

    const lock = await this.lockConversation(conversationId);
    try {
      const priorHistory = await this.messages.buildLlmHistory(
        userId,
        conversationId,
      );
      const isFirstMessage = priorHistory.length === 0;

      const userMessage = await this.messages.append(
        userId,
        conversationId,
        'user',
        content,
      );

      const reply = await this.llm.generateResponse(
        [...priorHistory, { role: 'user', content }],
        project.system_prompt,
      );

      const assistantMessage = await this.messages.append(
        userId,
        conversationId,
        'assistant',
        reply,
      );

      const updated = await this.conversations.markActivity(
        userId,
        conversationId,
        truncate(reply, 120),
        isFirstMessage ? truncate(content, 60) : undefined,
      );

      return {
        conversation: updated ?? conversation,
        userMessage,
        assistantMessage,
      };
    } finally {
      await this.redis.releaseLock(lock.key, lock.token);
    }
  }

  async *streamMessage(
    userId: string,
    conversationId: string,
    content: string,
  ): AsyncGenerator<ChatStreamFrame> {
    const conversation = await this.conversations.findOne(
      userId,
      conversationId,
    );
    const project = await this.projects.findOne(
      userId,
      String(conversation.project_id),
    );

    const lock = await this.lockConversation(conversationId);
    try {
      const priorHistory = await this.messages.buildLlmHistory(
        userId,
        conversationId,
      );
      const isFirstMessage = priorHistory.length === 0;

      const userMessage = await this.messages.append(
        userId,
        conversationId,
        'user',
        content,
      );
      yield { type: 'user', message: userMessage.toJSON() };

      let full = '';
      try {
        for await (const token of this.llm.generateResponseStream(
          [...priorHistory, { role: 'user', content }],
          project.system_prompt,
        )) {
          full += token;
          yield { type: 'token', value: token };
        }
      } catch (error) {
        yield {
          type: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'The assistant failed to respond.',
        };
        return;
      }

      const assistantMessage = await this.messages.append(
        userId,
        conversationId,
        'assistant',
        full,
      );
      const updated = await this.conversations.markActivity(
        userId,
        conversationId,
        truncate(full, 120),
        isFirstMessage ? truncate(content, 60) : undefined,
      );

      yield {
        type: 'done',
        message: assistantMessage.toJSON(),
        conversation: (updated ?? conversation).toJSON(),
      };
    } finally {
      await this.redis.releaseLock(lock.key, lock.token);
    }
  }
}
