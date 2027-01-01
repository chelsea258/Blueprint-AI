import type { Request, Response } from 'express';
import { db } from '../lib/dataStore.js';
import { eventBus } from '../events/eventBus.js';
import {
  listProviderConfigs,
  testProviderConnection,
  upsertProviderConfig,
} from '../services/settings.service.js';
import {
  getAIProvider,
  personalModel,
  personalProviders,
  personalConnection,
  setSessionConnection,
  PROVIDER_CATALOG,
} from '../providers/registry.js';
import { BadRequestError } from '../lib/errors.js';
import { getAdminOverview, setUserSuspension } from '../services/admin.service.js';
import type { AIProviderType } from '../models/types.js';

export function setSuspensionHandler(req: Request, res: Response) {
  if (typeof req.body?.suspended !== 'boolean') throw new BadRequestError('Expected a suspension status');
  setUserSuspension(req.auth!.userId, String(req.params.id), req.body.suspended);
  res.sendStatus(204);
}

export async function personalProviderHandler(req: Request, res: Response) {
  const { userId, sessionId } = req.auth!;
  const legacy = req.params.provider === undefined;
  const provider = legacy
    ? 'GEMINI'
    : personalProviders.find((p) => p === String(req.params.provider).toUpperCase());
  if (!provider) throw new BadRequestError('Unsupported personal provider.');
  if (req.method === 'DELETE') {
    setSessionConnection(userId, sessionId, provider);
    return res.sendStatus(204);
  }
  const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
  if (!apiKey || apiKey.length > 500) throw new BadRequestError('Enter a valid API key.');
  const selected = typeof req.body?.model === 'string' ? req.body.model.trim() : '';
  const model = legacy
    ? personalModel
    : selected || PROVIDER_CATALOG.find((p) => p.type === provider)!.defaultModel;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,119}$/.test(model) || model.includes(apiKey))
    throw new BadRequestError('Use a valid model identifier.');
  const result = await getAIProvider(provider).testConnection({ provider, apiKey, model });
  if (!result.ok) throw new BadRequestError(result.message);
  setSessionConnection(userId, sessionId, provider, { apiKey, model });
  res.sendStatus(204);
}

export function listProviderOptionsHandler(req: Request, res: Response) {
  const providers = listProviderConfigs(req.auth!.userId, req.auth!.sessionId).map(
    ({ type, displayName, isEnabled, requiresApiKey, hasApiKey, defaultModel }) => {
      const connection = personalConnection(req.auth!.userId, req.auth!.sessionId, type);
      return {
        type,
        displayName,
        isEnabled,
        requiresApiKey,
        hasApiKey,
        personalModel: connection?.model,
        defaultModel: personalProviders.some((p) => p === type) ? defaultModel : undefined,
      };
    },
  );
  res.json({ providers });
}

export function listProvidersHandler(req: Request, res: Response) {
  res.json({ providers: listProviderConfigs(req.auth!.userId) });
}

export function upsertProviderHandler(req: Request, res: Response) {
  const provider = upsertProviderConfig(req.auth!.userId, req.body);
  res.json({ provider });
}

export async function testProviderHandler(req: Request, res: Response) {
  const providerType = String(req.params.provider).toUpperCase() as AIProviderType;
  const result = await testProviderConnection(req.auth!.userId, providerType);
  res.json(result);
}

export function listNotificationsHandler(req: Request, res: Response) {
  const notifications = db.data.notifications.filter((n) => n.userId === req.auth!.userId).slice(0, 40);
  res.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  });
}

export function markNotificationsReadHandler(req: Request, res: Response) {
  const id = typeof req.params.id === 'string' ? req.params.id : null;
  for (const n of db.data.notifications) {
    if (n.userId === req.auth!.userId && (!id || n.id === id)) {
      n.isRead = true;
    }
  }
  db.save();
  res.json({ ok: true });
}

export function eventsStreamHandler(req: Request, res: Response) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const userId = req.auth!.userId;
  const onEvent = (evt: unknown) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(evt)}\n\n`);
    }
  };
  eventBus.on(`user:${userId}`, onEvent);

  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(': ping\n\n');
  }, 25_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    eventBus.off(`user:${userId}`, onEvent);
  });
}

export function adminOverviewHandler(_req: Request, res: Response) {
  res.json(getAdminOverview());
}
