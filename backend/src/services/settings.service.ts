import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { decryptSecret, encryptSecret, maskApiKey } from '../lib/crypto.js';
import { PROVIDER_CATALOG, getAIProvider, personalConnection, resolveRuntimeConfig } from '../providers/registry.js';
import type { AIProviderType } from '../models/types.js';

export function listProviderConfigs(userId: string, sessionId?: string) {
  const user = db.data.users.find((u) => u.id === userId);
  return PROVIDER_CATALOG.map((meta) => {
    const existing = db.data.providerConfigs.find(
      (c) => c.userId === userId && c.provider === meta.type,
    );
    const runtime = resolveRuntimeConfig(userId, meta.type, sessionId);
    const localOnly = process.env.RENDER === 'true' &&
      (meta.type === 'LM_STUDIO' || meta.type === 'OLLAMA') &&
      /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(runtime.baseUrl || '');
    let maskedKey: string | null = null;
    if (existing?.apiKeyEnc) {
      try {
        maskedKey = maskApiKey(decryptSecret(existing.apiKeyEnc));
      } catch {
        maskedKey = '••••••••';
      }
    }
    return {
      ...meta,
      isDefault: (user?.preferredProvider || 'OFFLINE') === meta.type,
      isEnabled: meta.type === 'OFFLINE' || Boolean(sessionId && personalConnection(userId,sessionId,meta.type)) || (!localOnly && existing?.isEnabled !== false && (!meta.requiresApiKey || Boolean(runtime.apiKey))),
      hasApiKey: Boolean(runtime.apiKey),
      maskedApiKey: maskedKey,
      baseUrl: runtime.baseUrl || '',
      model: existing?.model || meta.defaultModel,
      deploymentName: runtime.deploymentName || '',
      lastTestedAt: existing?.lastTestedAt || null,
      lastTestStatus: existing?.lastTestStatus || null,
    };
  });
}

export function upsertProviderConfig(
  userId: string,
  input: {
    provider: AIProviderType;
    apiKey?: string;
    clearApiKey?: boolean;
    baseUrl?: string | null;
    model?: string | null;
    deploymentName?: string | null;
    isEnabled?: boolean;
  },
) {
  const now = new Date().toISOString();
  let rec = db.data.providerConfigs.find(
    (c) => c.userId === userId && c.provider === input.provider,
  );
  if (!rec) {
    rec = {
      id: uuidv4(),
      userId,
      provider: input.provider,
      apiKeyEnc: null,
      baseUrl: null,
      model: null,
      deploymentName: null,
      isEnabled: true,
      lastTestedAt: null,
      lastTestStatus: null,
      createdAt: now,
      updatedAt: now,
    };
    db.data.providerConfigs.push(rec);
  }

  if (input.clearApiKey) {
    rec.apiKeyEnc = null;
  } else if (input.apiKey && input.apiKey.trim()) {
    rec.apiKeyEnc = encryptSecret(input.apiKey.trim());
  }
  if (input.baseUrl !== undefined) rec.baseUrl = input.baseUrl;
  if (input.model !== undefined) rec.model = input.model;
  if (input.deploymentName !== undefined) rec.deploymentName = input.deploymentName;
  if (input.isEnabled !== undefined) rec.isEnabled = input.isEnabled;
  rec.updatedAt = now;
  db.save();

  return listProviderConfigs(userId).find((p) => p.type === input.provider);
}

export async function testProviderConnection(userId: string, providerType: AIProviderType) {
  const provider = getAIProvider(providerType);
  const runtimeCfg = resolveRuntimeConfig(userId, providerType);
  const result = await provider.testConnection(runtimeCfg);

  let rec = db.data.providerConfigs.find(
    (c) => c.userId === userId && c.provider === providerType,
  );
  if (rec) {
    rec.lastTestedAt = new Date().toISOString();
    rec.lastTestStatus = result.ok ? 'healthy' : 'error';
    rec.updatedAt = rec.lastTestedAt;
    db.save();
  }
  return result;
}
