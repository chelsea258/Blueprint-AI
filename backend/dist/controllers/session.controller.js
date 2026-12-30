import { createSession, deleteSession, editMessage, getSessionWithMessages, listSessionsForUser, runStreamingSessionTurn, } from '../services/session.service.js';
export function listSessionsHandler(req, res) {
    res.json({ sessions: listSessionsForUser(req.auth.userId) });
}
export function createSessionHandler(req, res) {
    const data = createSession(req.auth.userId, req.body);
    res.status(201).json(data);
}
export function getSessionHandler(req, res) {
    const data = getSessionWithMessages(String(req.params.id), req.auth.userId, req.auth.role);
    res.json(data);
}
export function deleteSessionHandler(req, res) {
    deleteSession(String(req.params.id), req.auth.userId, req.auth.role);
    res.status(204).send();
}
export function editMessageHandler(req, res) {
    const message = editMessage(String(req.params.id), String(req.params.messageId), req.auth.userId, req.auth.role, req.body.content);
    res.json({ message });
}
export async function streamSessionHandler(req, res) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    const abortController = new AbortController();
    req.on('close', () => {
        abortController.abort();
    });
    const emit = (event, data) => {
        if (res.writableEnded)
            return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    try {
        await runStreamingSessionTurn(String(req.params.id), req.auth.userId, req.auth.role, req.body, abortController.signal, emit);
    }
    catch (err) {
        emit('error', { message: err instanceof Error ? err.message : 'Streaming failed' });
    }
    finally {
        if (!res.writableEnded) {
            res.end();
        }
    }
}
//# sourceMappingURL=session.controller.js.map