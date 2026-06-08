export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

export const refreshKey = (userId: string, jti: string): string =>
  `refresh:${userId}:${jti}`;

export const refreshKeyPattern = (userId: string): string =>
  `refresh:${userId}:*`;

export const conversationLockKey = (conversationId: string): string =>
  `lock:conversation:${conversationId}`;
