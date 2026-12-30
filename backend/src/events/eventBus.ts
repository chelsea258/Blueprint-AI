import { EventEmitter } from 'node:events';

export interface RealtimeEvent {
  type: 'notification' | 'job_progress' | 'blueprint_ready' | 'export_ready';
  userId: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

class AppEventBus extends EventEmitter {
  emitUserEvent(event: Omit<RealtimeEvent, 'timestamp'>) {
    const full: RealtimeEvent = { ...event, timestamp: new Date().toISOString() };
    this.emit(`user:${event.userId}`, full);
    this.emit('global', full);
  }
}

export const eventBus = new AppEventBus();
eventBus.setMaxListeners(200);
