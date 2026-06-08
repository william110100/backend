import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ProjectsService } from '../projects/projects.service';
import { MessagesService } from '../messages/messages.service';
import type { MessageDocument } from '../messages/schemas/message.schema';
import {
  Conversation,
  ConversationDocument,
} from './schemas/conversation.schema';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { RenameConversationDto } from './dto/rename-conversation.dto';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    private readonly projects: ProjectsService,
    private readonly messages: MessagesService,
  ) {}

  async create(
    userId: string,
    dto: CreateConversationDto,
  ): Promise<ConversationDocument> {
    const project = dto.projectId
      ? await this.projects.findOne(userId, dto.projectId)
      : await this.projects.ensureDefaultProject(userId);

    return this.conversationModel.create({
      project_id: project._id,
      user_id: userId,
      title: dto.title?.trim() || 'New conversation',
    });
  }

  findAll(userId: string): Promise<ConversationDocument[]> {
    return this.conversationModel
      .find({ user_id: userId })
      .sort({ updated_at: -1 })
      .exec();
  }

  async findOne(userId: string, id: string): Promise<ConversationDocument> {
    const conversation = await this.conversationModel
      .findOne({ _id: id, user_id: userId })
      .exec();
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  async rename(
    userId: string,
    id: string,
    dto: RenameConversationDto,
  ): Promise<ConversationDocument> {
    const conversation = await this.conversationModel
      .findOneAndUpdate(
        { _id: id, user_id: userId },
        { title: dto.title.trim() },
        { new: true },
      )
      .exec();
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  async remove(userId: string, id: string): Promise<void> {
    const conversation = await this.conversationModel
      .findOneAndDelete({ _id: id, user_id: userId })
      .exec();
    if (!conversation) throw new NotFoundException('Conversation not found');
    await this.messages.deleteByConversation(userId, id);
  }

  async listMessages(userId: string, id: string): Promise<MessageDocument[]> {
    await this.findOne(userId, id);
    return this.messages.listByConversation(userId, id);
  }

  async markActivity(
    userId: string,
    id: string,
    preview: string,
    title?: string,
  ): Promise<ConversationDocument | null> {
    const update: Record<string, unknown> = { preview };
    if (title) update.title = title;
    return this.conversationModel
      .findOneAndUpdate({ _id: id, user_id: userId }, update, { new: true })
      .exec();
  }
}
