import { createApp } from './app.js';
import { config } from './lib/config.js';
import { logger } from './lib/logger.js';
import { db } from './lib/dataStore.js';
import { disconnectPostgres, tryConnectPostgres } from './lib/prisma.js';
import { disconnectRedis, tryConnectRedis } from './lib/redis.js';
import { ensureSeedData } from './services/seed.service.js';
async function bootstrap() {
    await tryConnectPostgres();
    await tryConnectRedis();
    await ensureSeedData();
    const app = createApp();
    const server = app.listen(config.PORT, () => {
        logger.info(`Blueprint AI API listening on http://localhost:${config.PORT}`);
        logger.info(`Swagger OpenAPI docs available at http://localhost:${config.PORT}/api/docs`);
        logger.info(`Default AI provider: ${config.DEFAULT_AI_PROVIDER}`);
    });
    const shutdown = async (signal) => {
        logger.info(`Received ${signal}, shutting down gracefully...`);
        db.flush();
        server.close(async () => {
            await disconnectRedis();
            await disconnectPostgres();
            process.exit(0);
        });
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
}
bootstrap().catch((err) => {
    logger.error('Fatal server startup error', { err });
    process.exit(1);
});
//# sourceMappingURL=server.js.map