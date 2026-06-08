import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { documentToJson } from '../../common/utils/to-json';

export type ProjectDocument = HydratedDocument<Project>;

@Schema({
  collection: 'projects',
  timestamps: { createdAt: 'created_at', updatedAt: false },
  toJSON: documentToJson({
    user_id: 'userId',
    system_prompt: 'systemPrompt',
    created_at: 'createdAt',
  }),
})
export class Project {
  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user_id: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ default: '', maxlength: 4000 })
  system_prompt: string;

  created_at: Date;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);
