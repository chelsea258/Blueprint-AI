import rateLimit from 'express-rate-limit';
import { config, isTest } from '../lib/config.js';
export const apiLimiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: isTest ? 10_000 : config.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests. Please slow down and try again shortly.',
        },
    },
});
export const authLimiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: isTest ? 10_000 : config.AUTH_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: {
            code: 'AUTH_RATE_LIMITED',
            message: 'Too many authentication attempts. Please wait before retrying.',
        },
    },
});
//# sourceMappingURL=rateLimiter.js.map