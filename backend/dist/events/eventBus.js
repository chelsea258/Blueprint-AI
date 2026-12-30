import { EventEmitter } from 'node:events';
class AppEventBus extends EventEmitter {
    emitUserEvent(event) {
        const full = { ...event, timestamp: new Date().toISOString() };
        this.emit(`user:${event.userId}`, full);
        this.emit('global', full);
    }
}
export const eventBus = new AppEventBus();
eventBus.setMaxListeners(200);
//# sourceMappingURL=eventBus.js.map