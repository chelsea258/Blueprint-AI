import { Redis } from 'ioredis';
import { config } from './config.js';
import { logger } from './logger.js';

let redisClient: Redis | null = null;
let redisConnected = false;

export async function tryConnectRedis(): Promise<boolean> {
  if (!config.REDIS_URL) return false;
  const client = new Redis(config.REDIS_URL, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    lazyConnect: true,
    retryStrategy: () => null,
  });
  try {
    await client.connect();
    const pong = await client.ping();
    if (pong === 'PONG') {
      redisClient = client;
      redisConnected = true;
      logger.info('Redis connection established for BullMQ & caching');
      return true;
    }
  } catch {
    logger.info('Redis not reachable; using in-process background job runner');
    client.disconnect();
  }
  redisConnected = false;
  return false;
}

export function getRedis(): Redis | null {
  return redisClient;
}

export function isRedisConnected(): boolean {
  return redisConnected;
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit().catch(() => {});
    redisClient = null;
    redisConnected = false;
  }
}
