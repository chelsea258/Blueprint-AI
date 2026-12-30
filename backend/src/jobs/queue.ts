import { v4 as uuidv4 } from 'uuid';
import { getRedis, isRedisConnected } from '../lib/redis.js';
import { logger } from '../lib/logger.js';
import { eventBus } from '../events/eventBus.js';

export type JobName = 'blueprint-generation' | 'export-processing' | 'notification';

export interface TrackedJob {
  id: string;
  name: JobName;
  userId: string;
  status: 'queued' | 'active' | 'completed' | 'failed';
  progress: number;
  createdAt: string;
  completedAt?: string;
  error?: string;
}

const recentJobs: TrackedJob[] = [];
const MAX_TRACKED_JOBS = 100;

let bullQueue: any = null;

async function ensureBullQueue() {
  if (!isRedisConnected()) return null;
  if (bullQueue) return bullQueue;
  try {
    const { Queue } = await import('bullmq');
    const connection = getRedis();
    if (!connection) return null;
    bullQueue = new Queue('blueprint-ai-jobs', { connection });
    return bullQueue;
  } catch (err) {
    logger.warn('BullMQ queue init failed, using in-process runner', { err });
    return null;
  }
}

export async function enqueueJob<T>(
  name: JobName,
  userId: string,
  payload: Record<string, unknown>,
  handler: () => Promise<T>,
): Promise<{ jobId: string; mode: 'bullmq' | 'memory'; result?: T }> {
  const jobId = uuidv4();
  const tracked: TrackedJob = {
    id: jobId,
    name,
    userId,
    status: 'queued',
    progress: 0,
    createdAt: new Date().toISOString(),
  };
  recentJobs.unshift(tracked);
  if (recentJobs.length > MAX_TRACKED_JOBS) recentJobs.pop();

  eventBus.emitUserEvent({
    type: 'job_progress',
    userId,
    payload: { jobId, name, status: 'queued', progress: 0 },
  });

  const q = await ensureBullQueue();
  if (q) {
    await q.add(name, { ...payload, userId, jobId }).catch(() => {});
  }

  // Execute synchronously for callers needing immediate result while still emitting lifecycle telemetry
  tracked.status = 'active';
  tracked.progress = 35;
  eventBus.emitUserEvent({
    type: 'job_progress',
    userId,
    payload: { jobId, name, status: 'active', progress: 35 },
  });

  try {
    const result = await handler();
    tracked.status = 'completed';
    tracked.progress = 100;
    tracked.completedAt = new Date().toISOString();
    eventBus.emitUserEvent({
      type: 'job_progress',
      userId,
      payload: { jobId, name, status: 'completed', progress: 100 },
    });
    return { jobId, mode: q ? 'bullmq' : 'memory', result };
  } catch (err) {
    tracked.status = 'failed';
    tracked.error = err instanceof Error ? err.message : 'Job failed';
    tracked.completedAt = new Date().toISOString();
    eventBus.emitUserEvent({
      type: 'job_progress',
      userId,
      payload: { jobId, name, status: 'failed', error: tracked.error },
    });
    throw err;
  }
}

export function getQueueStats() {
  return {
    mode: isRedisConnected() ? 'bullmq-redis' : 'in-process-fallback',
    totalTracked: recentJobs.length,
    active: recentJobs.filter((j) => j.status === 'active').length,
    completed: recentJobs.filter((j) => j.status === 'completed').length,
    failed: recentJobs.filter((j) => j.status === 'failed').length,
    recent: recentJobs.slice(0, 15),
  };
}
