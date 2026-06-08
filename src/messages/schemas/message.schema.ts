import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { documentToJson } from '../../common/utils/to-json';

export const MESSAGE_ROLES = ['user', 'assistant', 'system'] as const;
export type MessageRole = (typeof MESSAGE_ROLES)[number];

export const MESSAGE_CONTENT_MAX = 8000;

export type MessageDocument = HydratedDocument<Message>;

@Schema({
  collection: 'messages',
  timestamps: { createdAt: 'created_at', updatedAt: false },
  toJSON: documentToJson({
    conversation_id: 'conversationId',
    user_id: 'userId',
    created_at: 'createdAt',
  }),
})
export class Message {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Conversation', required: true })
  conversation_id: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user_id: Types.ObjectId;

  @Prop({ required: true, type: String, enum: MESSAGE_ROLES })
  role: MessageRole;

  @Prop({ required: true, maxlength: MESSAGE_CONTENT_MAX })
  content: string;

  created_at: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);

MessageSchema.index({ conversation_id: 1, created_at: 1 });
