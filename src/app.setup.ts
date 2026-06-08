import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type { AppConfig } from './config/config.types';

export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  const { corsOrigin } = config.getOrThrow<AppConfig>('app');

  app.use(helmet());
  app.use(cookieParser());

  app.setGlobalPrefix('api', { exclude: ['health'] });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const httpInstance = app.getHttpAdapter().getInstance();
  if (typeof httpInstance?.set === 'function') {
    httpInstance.set('trust proxy', 1);
  }

  if (corsOrigin) {
    app.enableCors({
      origin: corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    });
  }

  app.enableShutdownHooks();
}
