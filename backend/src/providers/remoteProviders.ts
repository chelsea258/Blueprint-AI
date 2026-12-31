import { AppError, BadRequestError } from '../lib/errors.js';
import type { AIProviderType } from '../models/types.js';
import type { ProviderRuntimeConfig } from './types.js';
import { createArchitectProvider } from './architectProvider.js';

async function callRemoteCompletion(...args: Parameters<typeof requestCompletion>) {
  const [provider, , cfg, signal] = args;
  if (provider !== 'OLLAMA' && provider !== 'LM_STUDIO' && !cfg.apiKey) {
    throw new BadRequestError('Configure the ' + provider + ' API key in Settings > AI Providers.');
  }
  if (provider === 'AZURE_OPENAI' && (!cfg.baseUrl || cfg.baseUrl.includes('your-resource') || !cfg.deploymentName)) {
    throw new BadRequestError('Enter your Azure resource endpoint and deployment name in Settings > AI Providers.');
  }
  try {
    const timeout = AbortSignal.timeout(90000);
    const result = await requestCompletion(provider, args[1], cfg, signal ? AbortSignal.any([signal, timeout]) : timeout);
    if (!result.text.trim()) throw new AppError(provider + ' returned no text. Check the model and prompt.', 502);
    return result;
  } catch (err) {
    if (err instanceof AppError || signal?.aborted) throw err;
    throw new AppError('Cannot reach ' + provider + '. Check the endpoint from the backend server.', 502);
  }
}

async function geminiError(response: Response) {
  // Google error text can contain credentials or project identifiers. Only return fixed guidance.
  const body = await response.json().catch(() => null) as {
    error?: { message?: string; details?: Array<{ reason?: string }> };
  } | null;
  const details = body?.error?.details;
  const reasons = Array.isArray(details) ? details.map(d => d?.reason) : [];
  const message = String(body?.error?.message || '');
  const error = (hint: string) => new AppError(`Gemini HTTP ${response.status}. ${hint}`, 502);
  if (reasons.includes('API_KEY_HTTP_REFERRER_BLOCKED')) {
    return error('The key rejects requests from the backend. Use a server key for the Gemini API instead of a browser-restricted key.');
  }
  if (reasons.includes('API_KEY_IP_ADDRESS_BLOCKED')) {
    return error('The key does not allow this server’s outbound IP address. Check the key’s IP restrictions.');
  }
  if (reasons.includes('SERVICE_DISABLED')) {
    return error('Enable the Generative Language API in the Google Cloud project that owns this key.');
  }
  if (reasons.includes('API_KEY_SERVICE_BLOCKED')) {
    return error('The key’s API restrictions must permit the Generative Language API.');
  }
  if (/leaked/i.test(message)) return error('Google flagged this key as leaked. Revoke it and create a new key in Google AI Studio.');
  if (reasons.includes('API_KEY_INVALID') || /unrestricted standard key|api key not valid/i.test(message)) {
    return error('Create a new Gemini key in Google AI Studio and paste it into Settings > Free AI.');
  }
  if (/free tier (is )?(not available|unavailable)/i.test(message)) {
    return error('Google reports that the free tier is unavailable for this project. Choose Offline for free use.');
  }
  if (response.status === 403) {
    return error('Google denied access. Check the project status in Google AI Studio for verification or restrictions, then check that the key permits server requests to the Gemini API.');
  }
  if (response.status === 429) return error('Google reported a quota or rate limit. Check your limits in Google AI Studio or choose Offline.');
  return error('Check the model and project status in Google AI Studio.');
}

async function requestCompletion(
  provider: AIProviderType,
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  cfg: ProviderRuntimeConfig,
  signal?: AbortSignal,
): Promise<{ text: string; model: string; tokensIn: number; tokensOut: number }> {
  const model = cfg.model || getDefaultModel(provider);

  if (provider === 'OPENROUTER' || provider === 'OPENAI' || provider === 'AZURE_OPENAI' || provider === 'LM_STUDIO') {
    const baseUrl =
      provider === 'OPENROUTER' ? 'https://openrouter.ai/api/v1/chat/completions' : provider === 'AZURE_OPENAI'
        ? `${(cfg.baseUrl || '').replace(/\/$/, '')}/openai/v1/chat/completions`
        : provider === 'LM_STUDIO'
          ? `${(cfg.baseUrl || 'http://localhost:1234/v1').replace(/\/$/, '')}/chat/completions`
          : `${(cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (provider === 'AZURE_OPENAI') {
      headers.Authorization = 'Bearer ' + cfg.apiKey;
    } else if (cfg.apiKey) {
      headers.Authorization = `Bearer ${cfg.apiKey}`;
    }

    const res = await fetch(baseUrl, {
      redirect: 'error',
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model: provider === 'AZURE_OPENAI' ? cfg.deploymentName : model,
        messages,
      }),
    });
    if (!res.ok) {
      throw new AppError(provider + ' returned HTTP ' + res.status + '. Check credentials, quota and model in AI Providers.', 502);
    }
    const data = (await res.json()) as any;
    return {
      text: data?.choices?.[0]?.message?.content || '',
      model: data?.model || model,
      tokensIn: data?.usage?.prompt_tokens || Math.ceil(JSON.stringify(messages).length / 4),
      tokensOut: data?.usage?.completion_tokens || 200,
    };
  }

  if (provider === 'ANTHROPIC') {
    const systemText = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const chatMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role, content: m.content }));
    const res = await fetch(`${(cfg.baseUrl || 'https://api.anthropic.com').replace(/\/$/, '')}/v1/messages`, {
      redirect: 'error',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey || '',
        'anthropic-version': '2023-06-01',
      },
      signal,
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        system: systemText,
        messages: chatMessages,
      }),
    });
    if (!res.ok) {
      throw new AppError(provider + ' returned HTTP ' + res.status + '. Check credentials, quota and model in AI Providers.', 502);
    }
    const data = (await res.json()) as any;
    return {
      text: data?.content?.[0]?.text || '',
      model: data?.model || model,
      tokensIn: data?.usage?.input_tokens || 200,
      tokensOut: data?.usage?.output_tokens || 200,
    };
  }

  if (provider === 'GEMINI') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
    const systemText = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const res = await fetch(url, {
      redirect: 'error',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey || '' },
      signal,
      body: JSON.stringify({
        systemInstruction: systemText ? { parts: [{ text: systemText }] } : undefined,
        contents,
        generationConfig: { temperature: 0.35 },
      }),
    });
    if (!res.ok) throw await geminiError(res);
    const data = (await res.json()) as any;
    return {
      text: data?.candidates?.[0]?.content?.parts?.[0]?.text || '',
      model,
      tokensIn: data?.usageMetadata?.promptTokenCount || 200,
      tokensOut: data?.usageMetadata?.candidatesTokenCount || 200,
    };
  }

  // OLLAMA
  const res = await fetch(`${(cfg.baseUrl || 'http://localhost:11434').replace(/\/$/, '')}/api/chat`, {
      redirect: 'error',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model,
      messages,
      stream: false,
    }),
  });
  if (!res.ok) {
    throw new AppError(provider + ' returned HTTP ' + res.status + '. Check credentials, quota and model in AI Providers.', 502);
  }
  const data = (await res.json()) as any;
  return {
    text: data?.message?.content || '',
    model: data?.model || model,
    tokensIn: data?.prompt_eval_count || 150,
    tokensOut: data?.eval_count || 200,
  };
}

function getDefaultModel(provider: AIProviderType): string {
  switch (provider) {
    case 'OPENROUTER': return 'openrouter/free';
    case 'OPENAI': return 'gpt-4o-mini';
    case 'ANTHROPIC': return 'claude-sonnet-4-6';
    case 'GEMINI': return 'gemini-3.5-flash-lite';
    case 'AZURE_OPENAI': return 'gpt-4o';
    case 'OLLAMA': return 'llama3.1';
    case 'LM_STUDIO': return 'local-model';
    default: return 'architect-v3';
  }
}


export function createRemoteProvider(type: Exclude<AIProviderType, 'OFFLINE'>, displayName: string) {
  return createArchitectProvider(type, displayName, { complete: callRemoteCompletion, defaultModel: getDefaultModel });
}
