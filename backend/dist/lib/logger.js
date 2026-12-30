import winston from 'winston';
import { config, isProd, isTest } from './config.js';
const { combine, timestamp, errors, json, colorize, printf } = winston.format;
const devFormat = combine(colorize(), timestamp({ format: 'HH:mm:ss' }), errors({ stack: true }), printf(({ level, message, timestamp: ts, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `[${ts}] ${level}: ${stack || message}${metaStr}`;
}));
export const logger = winston.createLogger({
    level: isTest ? 'error' : config.LOG_LEVEL,
    format: isProd ? combine(timestamp(), errors({ stack: true }), json()) : devFormat,
    transports: [new winston.transports.Console()],
});
//# sourceMappingURL=logger.js.map