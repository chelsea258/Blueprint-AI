import { Worker } from 'bullmq';
import { tryConnectRedis, getRedis, disconnectRedis } from './lib/redis.js';
import { tryConnectPostgres, disconnectPostgres } from './lib/prisma.js';
import { logger } from './lib/logger.js';
async function startWorker() {
    await tryConnectPostgres();
    const redisOk = await tryConnectRedis();
    if (!redisOk) {
        logger.warn('Redis unavailable; BullMQ standalone worker waiting (in-process fallback handles jobs in API server).');
        return;
    }
    const connection = getRedis();
    const worker = new Worker('blueprint-ai-jobs', async (job) => {
        logger.info('Processing BullMQ job', { id: job.id, name: job.name, data: job.data });
        return { processed: true, at: new Date().toISOString() };
    }, { connection, concurrency: 5 });
    worker.on('completed', (job) => logger.info('Job completed', { id: job.id, name: job.name }));
    worker.on('failed', (job, err) => logger.error('Job failed', { id: job?.id, name: job?.name, err }));
    const shutdown = async () => {
        logger.info('Shutting down BullMQ worker...');
        await worker.close();
        await disconnectRedis();
        await disconnectPostgres();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
startWorker().catch((err) => {
    logger.error('Worker bootstrap failed', { err });
    process.exit(1);
});
//# sourceMappingURL=worker.js.map