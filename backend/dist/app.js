import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { config } from './lib/config.js';
import { isPostgresConnected } from './lib/prisma.js';
import { isRedisConnected } from './lib/redis.js';
import { openApiSpec } from './models/openapi.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.routes.js';
import { projectRouter } from './routes/project.routes.js';
import { sessionRouter } from './routes/session.routes.js';
import { adminRouter, notificationRouter, settingsRouter } from './routes/system.routes.js';
import { getQueueStats } from './jobs/queue.js';
export function createApp() {
    const app = express();
    app.set('trust proxy', 1);
    const allowedOrigins = config.CLIENT_ORIGIN.split(',').map((s) => s.trim());
    app.use(cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
                callback(null, true);
                return;
            }
            callback(null, false);
        },
        credentials: true,
    }));
    app.use(helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false, // Swagger UI & flexible local dev origins
    }));
    app.use(compression());
    app.use(cookieParser());
    app.use(express.json({ limit: '4mb' }));
    app.use(express.urlencoded({ extended: true }));
    // Liveness & Readiness Probes
    app.get('/health', (_req, res) => {
        res.json({
            status: 'ok',
            service: 'blueprint-ai-backend',
            version: '1.0.0',
            uptimeSeconds: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
        });
    });
    app.get('/ready', (_req, res) => {
        res.json({
            status: 'ready',
            storage: isPostgresConnected() ? 'postgresql' : 'local-transactional-json',
            redis: isRedisConnected() ? 'connected' : 'in-process-fallback',
            queue: getQueueStats().mode,
        });
    });
    // OpenAPI 3.1 Swagger Docs
    app.get('/api/openapi.json', (_req, res) => res.json(openApiSpec));
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
    // Versioned API v1
    app.use('/api/v1', apiLimiter);
    app.use('/api/v1/auth', authRouter);
    app.use('/api/v1/projects', projectRouter);
    app.use('/api/v1/sessions', sessionRouter);
    app.use('/api/v1/settings', settingsRouter);
    app.use('/api/v1/notifications', notificationRouter);
    app.use('/api/v1/admin', adminRouter);
    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map