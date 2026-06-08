import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-objectid.pipe';
import { ChatService, ChatStreamFrame } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';

@Controller('conversations')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post(':id/messages')
  send(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.chat.sendMessage(userId, id, dto.content);
  }

  @Post(':id/messages/stream')
  @HttpCode(HttpStatus.OK)
  async stream(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: SendMessageDto,
    @Res() res: Response,
  ): Promise<void> {
    const frames = this.chat.streamMessage(userId, id, dto.content);

    const first = await frames.next();

    res.set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();

    const write = (frame: ChatStreamFrame) =>
      res.write(`data: ${JSON.stringify(frame)}\n\n`);

    try {
      if (!first.done) write(first.value);
      for await (const frame of frames) write(frame);
    } catch {
      write({ type: 'error', message: 'The assistant failed to respond.' });
    } finally {
      res.end();
    }
  }
}
