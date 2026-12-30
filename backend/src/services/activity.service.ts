import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { eventBus } from '../events/eventBus.js';
import type { NotificationRecord } from '../models/types.js';

export function logActivity(
  userId: string,
  action: string,
  entity: string,
  message: string,
  projectId: string | null = null,
  metadata: Record<string, unknown> = {},
) {
  db.data.activityLogs.unshift({
    id: uuidv4(),
    userId,
    projectId,
    action,
    entity,
    message,
    metadata,
    createdAt: new Date().toISOString(),
  });
  if (db.data.activityLogs.length > 500) {
    db.data.activityLogs.length = 500;
  }
  db.save();
}

export function logAudit(
  userId: string | null,
  action: string,
  status: 'success' | 'failure',
  ipAddress?: string,
  userAgent?: string,
  details: Record<string, unknown> = {},
) {
  db.data.auditLogs.unshift({
    id: uuidv4(),
    userId,
    action,
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
    status,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.data.auditLogs.length > 1000) {
    db.data.auditLogs.length = 1000;
  }
  db.save();
}

export function createNotification(
  userId: string,
  type: NotificationRecord['type'],
  title: string,
  message: string,
  link: string | null = null,
): NotificationRecord {
  const rec: NotificationRecord = {
    id: uuidv4(),
    userId,
    type,
    title,
    message,
    isRead: false,
    link,
    createdAt: new Date().toISOString(),
  };
  db.data.notifications.unshift(rec);
  if (db.data.notifications.length > 400) {
    db.data.notifications.length = 400;
  }
  db.save();
  eventBus.emitUserEvent({
    type: 'notification',
    userId,
    payload: { ...rec },
  });
  return rec;
}
