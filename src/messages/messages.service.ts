import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Message,
  MessageDocument,
  MessageRole,
} from './schemas/message.schema';
import type { LlmMessage } from '../llm/interfaces/llm.interface';

export const MESSAGE_LIST_LIMIT = 500;
export const LLM_HISTORY_LIMIT = 40;

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
  ) {}

  listByConversation(
    userId: string,
    conversationId: string,
  ): Promise<MessageDocument[]> {
    return this.messageModel
      .find({ conversation_id: conversationId, user_id: userId })
      .sort({ created_at: 1 })
      .limit(MESSAGE_LIST_LIMIT)
      .exec();
  }

  async buildLlmHistory(
    userId: string,
    conversationId: string,
  ): Promise<LlmMessage[]> {
    const recent = await this.messageModel
      .find({ conversation_id: conversationId, user_id: userId })
      .sort({ created_at: -1 })
      .limit(LLM_HISTORY_LIMIT)
      .select('role content')
      .lean()
      .exec();

    return recent.reverse().map((m) => ({ role: m.role, content: m.content }));
  }

  append(
    userId: string,
    conversationId: string,
    role: MessageRole,
    content: string,
  ): Promise<MessageDocument> {
    return this.messageModel.create({
      conversation_id: conversationId,
      user_id: userId,
      role,
      content,
    });
  }

  async deleteByConversation(
    userId: string,
    conversationId: string,
  ): Promise<void> {
    await this.messageModel
      .deleteMany({ conversation_id: conversationId, user_id: userId })
      .exec();
  }
}
