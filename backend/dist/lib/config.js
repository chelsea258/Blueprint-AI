import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config();
const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
    PUBLIC_APP_URL: z.string().default('http://localhost:5173'),
    STORAGE_MODE: z.enum(['auto', 'postgres', 'file']).default('auto'),
    DATABASE_URL: z.string().optional(),
    REDIS_URL: z.string().optional(),
    JWT_ACCESS_SECRET: z
        .string()
        .min(16)
        .default('blueprint-ai-dev-access-secret-key-min-32-chars-change-in-prod'),
    JWT_REFRESH_SECRET: z
        .string()
        .min(16)
        .default('blueprint-ai-dev-refresh-secret-key-min-32-chars-change-in-prod'),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    JWT_REFRESH_REMEMBER_EXPIRES_IN: z.string().default('30d'),
    ENCRYPTION_KEY: z
        .string()
        .min(32)
        .default('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
    COOKIE_SECURE: z
        .string()
        .transform((v) => v === 'true')
        .default('false'),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(500),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60),
    DEFAULT_AI_PROVIDER: z
        .enum(['OPENAI', 'ANTHROPIC', 'GEMINI', 'AZURE_OPENAI', 'OLLAMA', 'LM_STUDIO', 'OFFLINE'])
        .default('OFFLINE'),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().default('gpt-4o-mini'),
    ANTHROPIC_API_KEY: z.string().optional(),
    ANTHROPIC_MODEL: z.string().default('claude-3-5-sonnet-latest'),
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
    AZURE_OPENAI_API_KEY: z.string().optional(),
    AZURE_OPENAI_ENDPOINT: z.string().optional(),
    AZURE_OPENAI_DEPLOYMENT: z.string().optional(),
    OLLAMA_BASE_URL: z.string().default('http://localhost:11434'),
    OLLAMA_MODEL: z.string().default('llama3.1'),
    LM_STUDIO_BASE_URL: z.string().default('http://localhost:1234/v1'),
    LM_STUDIO_MODEL: z.string().default('local-model'),
    SEED_DEMO_ADMIN_EMAIL: z.string().default('admin@blueprintai.dev'),
    SEED_DEMO_ADMIN_PASSWORD: z.string().default('Admin@Blueprint2026!'),
    SEED_DEMO_USER_EMAIL: z.string().default('rufaro@blueprintai.dev'),
    SEED_DEMO_USER_PASSWORD: z.string().default('Demo@Blueprint2026!'),
    LOG_LEVEL: z.string().default('info'),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
    throw new Error('Environment validation failed');
}
export const config = parsed.data;
export const isProd = config.NODE_ENV === 'production';
export const isTest = config.NODE_ENV === 'test';
//# sourceMappingURL=config.js.map