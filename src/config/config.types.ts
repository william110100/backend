import { ConfigType } from '@nestjs/config';
import {
  appConfig,
  cookieConfig,
  databaseConfig,
  jwtConfig,
  llmConfig,
  redisConfig,
  securityConfig,
  throttleConfig,
} from './configuration';

export type AppConfig = ConfigType<typeof appConfig>;
export type DatabaseConfig = ConfigType<typeof databaseConfig>;
export type RedisConfig = ConfigType<typeof redisConfig>;
export type JwtConfig = ConfigType<typeof jwtConfig>;
export type CookieConfig = ConfigType<typeof cookieConfig>;
export type LlmConfig = ConfigType<typeof llmConfig>;
export type SecurityConfig = ConfigType<typeof securityConfig>;
export type ThrottleConfig = ConfigType<typeof throttleConfig>;
