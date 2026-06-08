import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { documentToJson } from '../../common/utils/to-json';

export type ConversationDocument = HydratedDocument<Conversation>;

@Schema({
  collection: 'conversations',
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  toJSON: documentToJson({
    project_id: 'projectId',
    user_id: 'userId',
    created_at: 'createdAt',
    updated_at: 'updatedAt',
  }),
})
export class Conversation {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Project', required: true })
  project_id: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({
    required: true,
    trim: true,
    maxlength: 200,
    default: 'New conversation',
  })
  title: string;

  @Prop({ default: '', maxlength: 200 })
  preview: string;

  created_at: Date;
  updated_at: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);

ConversationSchema.index({ user_id: 1, updated_at: -1 });
ConversationSchema.index({ user_id: 1, project_id: 1 });
