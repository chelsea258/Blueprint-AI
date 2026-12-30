import { Redis } from 'ioredis';
import { config } from './config.js';
import { logger } from './logger.js';
let redisClient = null;
let redisConnected = false;
export async function tryConnectRedis() {
    if (!config.REDIS_URL)
        return false;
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
    }
    catch {
        logger.info('Redis not reachable; using in-process background job runner');
        client.disconnect();
    }
    redisConnected = false;
    return false;
}
export function getRedis() {
    return redisClient;
}
export function isRedisConnected() {
    return redisConnected;
}
export async function disconnectRedis() {
    if (redisClient) {
        await redisClient.quit().catch(() => { });
        redisClient = null;
        redisConnected = false;
    }
}
//# sourceMappingURL=redis.js.map