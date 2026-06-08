import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().port().default(8080),

  MONGO_URI: Joi.string().required(),
  REDIS_URL: Joi.string().required(),

  JWT_ACCESS_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  ACCESS_TOKEN_TTL: Joi.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: Joi.number().default(7),

  COOKIE_SECURE: Joi.boolean().default(false),
  COOKIE_DOMAIN: Joi.string().allow('').default(''),

  CORS_ORIGIN: Joi.string().allow('').default(''),

  GEMINI_API_KEY: Joi.string().required(),
  GEMINI_BASE_URL: Joi.string()
    .uri()
    .default('https://generativelanguage.googleapis.com/v1beta'),
  LLM_MODEL: Joi.string().default('gemini-2.5-flash'),
  LLM_TIMEOUT_MS: Joi.number().default(30000),
  LLM_MAX_RETRIES: Joi.number().default(2),
  LLM_BACKOFF_BASE_MS: Joi.number().default(300),

  BCRYPT_ROUNDS: Joi.number().min(10).default(12),
  THROTTLE_TTL: Joi.number().default(60),
  THROTTLE_LIMIT: Joi.number().default(100),
});
