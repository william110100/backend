import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '8080', 10),
  corsOrigin: process.env.CORS_ORIGIN ?? '',
}));

export const databaseConfig = registerAs('database', () => ({
  uri: process.env.MONGO_URI!,
}));

export const redisConfig = registerAs('redis', () => ({
  url: process.env.REDIS_URL!,
}));

export const jwtConfig = registerAs('jwt', () => ({
  accessSecret: process.env.JWT_ACCESS_SECRET!,
  accessTtl: process.env.ACCESS_TOKEN_TTL ?? '15m',
  refreshSecret: process.env.JWT_REFRESH_SECRET!,
  refreshTtlDays: parseInt(process.env.REFRESH_TOKEN_TTL_DAYS ?? '7', 10),
}));

export const cookieConfig = registerAs('cookie', () => ({
  secure: (process.env.COOKIE_SECURE ?? 'false') === 'true',
  domain: process.env.COOKIE_DOMAIN || undefined,
  refreshTtlDays: parseInt(process.env.REFRESH_TOKEN_TTL_DAYS ?? '7', 10),
}));

export const llmConfig = registerAs('llm', () => ({
  apiKey: process.env.GEMINI_API_KEY!,
  baseUrl:
    process.env.GEMINI_BASE_URL ??
    'https://generativelanguage.googleapis.com/v1beta',
  model: process.env.LLM_MODEL ?? 'gemini-2.5-flash',
  timeoutMs: parseInt(process.env.LLM_TIMEOUT_MS ?? '30000', 10),
  maxRetries: parseInt(process.env.LLM_MAX_RETRIES ?? '2', 10),
  backoffBaseMs: parseInt(process.env.LLM_BACKOFF_BASE_MS ?? '300', 10),
}));

export const securityConfig = registerAs('security', () => ({
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10),
}));

export const throttleConfig = registerAs('throttle', () => ({
  ttl: parseInt(process.env.THROTTLE_TTL ?? '60', 10),
  limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
}));

export const configFactories = [
  appConfig,
  databaseConfig,
  redisConfig,
  jwtConfig,
  cookieConfig,
  llmConfig,
  securityConfig,
  throttleConfig,
];

export default configFactories;
