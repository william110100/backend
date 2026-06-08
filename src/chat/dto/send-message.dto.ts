import { IsString, MaxLength, MinLength } from 'class-validator';
import { MESSAGE_CONTENT_MAX } from '../../messages/schemas/message.schema';

export class SendMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(MESSAGE_CONTENT_MAX)
  content: string;
}
