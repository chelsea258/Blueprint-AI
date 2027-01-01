import type { AIProviderType, SessionRecord } from '../models/types.js';
import { BadRequestError } from '../lib/errors.js';
import { config } from '../lib/config.js';
import { decryptSecret } from '../lib/crypto.js';
import { db } from '../lib/dataStore.js';
import { offlineRuleEngine } from './offlineRuleEngine.js';
import { createRemoteProvider } from './remoteProviders.js';
import type { AIProvider, ProviderRuntimeConfig } from './types.js';

const providerMap: Record<AIProviderType, AIProvider> = {
  OFFLINE: offlineRuleEngine,
  OPENROUTER: createRemoteProvider('OPENROUTER', 'OpenRouter'),
  OPENAI: createRemoteProvider('OPENAI', 'OpenAI'),
  ANTHROPIC: createRemoteProvider('ANTHROPIC', 'Anthropic'),
  GEMINI: createRemoteProvider('GEMINI', 'Google Gemini'),
  AZURE_OPENAI: createRemoteProvider('AZURE_OPENAI', 'Azure OpenAI'),
  OLLAMA: createRemoteProvider('OLLAMA', 'Ollama'),
  LM_STUDIO: createRemoteProvider('LM_STUDIO', 'LM Studio'),
};

export const PROVIDER_CATALOG: {
  type: AIProviderType;
  displayName: string;
  description: string;
  defaultModel: string;
  requiresApiKey: boolean;
  supportsBaseUrl: boolean;
  defaultBaseUrl?: string;
}[] = [
  {
    type: 'OFFLINE',
    displayName: 'Offline Architect Engine',
    description:
      'Deterministic senior Solution Architect rule engine. Zero API keys required, instant structured reasoning.',
    defaultModel: 'architect-v3',
    requiresApiKey: false,
    supportsBaseUrl: false,
  },
  {
    type: 'OPENROUTER',
    displayName: 'OpenRouter',
    defaultModel: config.OPENROUTER_MODEL,
    description:
      'Free router or a pinned model ID. Review routing and data policies before sending sensitive information.',
    requiresApiKey: true,
    supportsBaseUrl: false,
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
  },
  {
    type: 'OPENAI',
    displayName: 'OpenAI',
    description: 'GPT-4o / GPT-4o-mini models for architectural consultation and executive synthesis.',
    defaultModel: config.OPENAI_MODEL,
    requiresApiKey: true,
    supportsBaseUrl: true,
    defaultBaseUrl: 'https://api.openai.com/v1',
  },
  {
    type: 'ANTHROPIC',
    displayName: 'Anthropic',
    description: 'Claude for nuanced system design reviews and tradeoff analysis.',
    defaultModel: config.ANTHROPIC_MODEL,
    requiresApiKey: true,
    supportsBaseUrl: true,
    defaultBaseUrl: 'https://api.anthropic.com',
  },
  {
    type: 'GEMINI',
    displayName: 'Google Gemini',
    description: 'Gemini for fast structured analysis and large context sessions.',
    defaultModel: config.GEMINI_MODEL,
    requiresApiKey: true,
    supportsBaseUrl: false,
  },
  {
    type: 'AZURE_OPENAI',
    displayName: 'Azure OpenAI',
    description: 'Enterprise-hosted Azure OpenAI deployments for regulated environments.',
    defaultModel: config.AZURE_OPENAI_DEPLOYMENT || 'gpt-4o',
    requiresApiKey: true,
    supportsBaseUrl: true,
    defaultBaseUrl: config.AZURE_OPENAI_ENDPOINT || 'https://your-resource.openai.azure.com',
  },
  {
    type: 'OLLAMA',
    displayName: 'Ollama (Local)',
    description: 'Use the installed model tag for Qwen 3, DeepSeek, Llama 3.3, Mistral Small or Gemma 3.',
    defaultModel: config.OLLAMA_MODEL,
    requiresApiKey: false,
    supportsBaseUrl: true,
    defaultBaseUrl: config.OLLAMA_BASE_URL,
  },
  {
    type: 'LM_STUDIO',
    displayName: 'LM Studio (Local)',
    description: 'OpenAI-compatible local inference server via LM Studio.',
    defaultModel: config.LM_STUDIO_MODEL,
    requiresApiKey: false,
    supportsBaseUrl: true,
    defaultBaseUrl: config.LM_STUDIO_BASE_URL,
  },
];

export function getAIProvider(type: AIProviderType): AIProvider {
  if (!Object.hasOwn(providerMap, type)) throw new BadRequestError('Unknown AI provider');
  return providerMap[type];
}

// Personal credentials are scoped to a login session and never serialized to disk.
export const personalProviders = ['GEMINI', 'OPENROUTER', 'OPENAI', 'ANTHROPIC'] as const;
export type PersonalProvider = (typeof personalProviders)[number];
const personalKeys = new WeakMap<SessionRecord, Map<AIProviderType, { apiKey: string; model: string }>>();
export function personalConnection(userId: string, sessionId: string, provider: AIProviderType) {
  const session = db.data.sessions.find((s) => s.id === sessionId && s.userId === userId && !s.isRevoked);
  return session && personalKeys.get(session)?.get(provider);
}

export function revokeSession(session: SessionRecord) {
  personalKeys.delete(session);
  session.isRevoked = true;
}

export const personalModel = 'gemini-3.5-flash-lite';

export function setSessionConnection(
  userId: string,
  sessionId: string,
  provider: PersonalProvider,
  credentials?: { apiKey: string; model: string },
) {
  const session = db.data.sessions.find((s) => s.userId === userId && s.id === sessionId && !s.isRevoked);
  if (!session) throw new BadRequestError('Please sign in again.');
  const keys = personalKeys.get(session) ?? new Map();
  if (credentials) keys.set(provider, credentials);
  else keys.delete(provider);
  personalKeys.set(session, keys);
}

export function resolveRuntimeConfig(
  userId: string,
  providerType: AIProviderType,
  sessionId?: string,
): ProviderRuntimeConfig {
  const personal = sessionId && personalConnection(userId, sessionId, providerType);
  // Personal keys always use the built-in provider endpoint, never an admin override.
  if (personal) return { provider: providerType, ...personal };
  const userCfg = db.data.providerConfigs.find((c) => c.userId === userId && c.provider === providerType);

  let apiKey: string | null = null;
  if (userCfg?.apiKeyEnc) {
    try {
      apiKey = decryptSecret(userCfg.apiKeyEnc);
    } catch {
      apiKey = null;
    }
  } else {
    if (providerType === 'OPENROUTER') apiKey = config.OPENROUTER_API_KEY || null;
    if (providerType === 'OPENAI') apiKey = config.OPENAI_API_KEY || null;
    if (providerType === 'ANTHROPIC') apiKey = config.ANTHROPIC_API_KEY || null;
    if (providerType === 'GEMINI') apiKey = config.GEMINI_API_KEY || null;
    if (providerType === 'AZURE_OPENAI') apiKey = config.AZURE_OPENAI_API_KEY || null;
  }

  const catalog = PROVIDER_CATALOG.find((p) => p.type === providerType);
  // A shared server credential must only go to the server's configured endpoint.
  const serverKey = apiKey && !userCfg?.apiKeyEnc;
  return {
    provider: providerType,
    apiKey,
    baseUrl: (!serverKey && userCfg?.baseUrl) || catalog?.defaultBaseUrl || null,
    model: userCfg?.model || catalog?.defaultModel || null,
    deploymentName:
      providerType === 'AZURE_OPENAI'
        ? userCfg?.deploymentName || config.AZURE_OPENAI_DEPLOYMENT || null
        : null,
  };
}
