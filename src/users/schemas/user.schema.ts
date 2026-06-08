import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { documentToJson } from '../../common/utils/to-json';

export type UserDocument = HydratedDocument<User>;

@Schema({
  collection: 'users',
  timestamps: { createdAt: 'created_at', updatedAt: false },
  toJSON: documentToJson({ created_at: 'createdAt' }, ['hashed_password']),
})
export class User {
  @Prop({ required: true, trim: true, maxlength: 80 })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, select: false })
  hashed_password: string;

  created_at: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
