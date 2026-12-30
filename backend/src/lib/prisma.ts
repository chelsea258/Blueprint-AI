import { config } from './config.js';
import { logger } from './logger.js';

let prismaClient: any = null;
let postgresConnected = false;

export async function tryConnectPostgres(): Promise<boolean> {
  if (config.STORAGE_MODE === 'file' || !config.DATABASE_URL) {
    postgresConnected = false;
    return false;
  }
  try {
    const { PrismaClient } = await import('@prisma/client');
    const client = new PrismaClient({
      datasources: { db: { url: config.DATABASE_URL } },
    });
    await client.$connect();
    await client.$queryRaw`SELECT 1`;
    prismaClient = client;
    postgresConnected = true;
    logger.info('PostgreSQL connection established via Prisma ORM');
    return true;
  } catch (err) {
    postgresConnected = false;
    if (config.STORAGE_MODE === 'postgres') {
      logger.error('PostgreSQL required (STORAGE_MODE=postgres) but connection failed', { err });
      throw err;
    }
    logger.info('PostgreSQL not reachable; using persistent local transactional store for dev/standalone mode');
    return false;
  }
}

export function getPrisma() {
  return prismaClient;
}

export function isPostgresConnected(): boolean {
  return postgresConnected;
}

export async function disconnectPostgres(): Promise<void> {
  if (prismaClient) {
    await prismaClient.$disconnect();
    prismaClient = null;
    postgresConnected = false;
  }
}
