import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import type { AppConfig } from './config/config.types';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const { port } = app.get(ConfigService).getOrThrow<AppConfig>('app');
  await app.listen(port);

  Logger.log(`Backend listening on port ${port}`, 'Bootstrap');
}

void bootstrap();
