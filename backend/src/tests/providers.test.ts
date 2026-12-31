import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { config } from '../lib/config.js';
import { db } from '../lib/dataStore.js';
import { getAIProvider, resolveRuntimeConfig } from '../providers/registry.js';
import { listProviderConfigs, upsertProviderConfig } from '../services/settings.service.js';
import { generateBlueprintForProject } from '../services/blueprint.service.js';

const key = config.OPENAI_API_KEY;
const geminiKey = config.GEMINI_API_KEY;
const project = { name: 'Planner', domain: 'SaaS', ideaPrompt: 'Plan weekly tasks for teams' };
beforeEach(() => db.reset());
afterEach(() => {
  config.OPENAI_API_KEY = key;
  config.GEMINI_API_KEY = geminiKey;
  vi.unstubAllGlobals();
});

it('allows a regular user to connect Gemini for just one session without saving the key', async () => {
  config.GEMINI_API_KEY = undefined;
  const app = createApp();
  const credentials = { email: 'member@example.com', password: 'TestPassword777' };
  const first = await request(app).post('/api/v1/auth/register').send({ name: 'Test Member', ...credentials }).expect(201);
  const second = await request(app).post('/api/v1/auth/login').send(credentials).expect(200);
  const auth = 'Bearer ' + first.body.accessToken;
  const endpoint = '/api/v1/settings/personal-gemini';
  const options = async (token: string) => {
    const response = await request(app).get('/api/v1/settings/provider-options').set('Authorization', token).expect(200);
    return response.body.providers.find((p: { type: string }) => p.type === 'GEMINI').isEnabled;
  };
  const remote = vi.fn(async (url: string, init: RequestInit) => {
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
    if (new Headers(init.headers).get('x-goog-api-key') !== 'test-personal-secret') return new Response('', { status: 403 });
    return Response.json({ candidates: [{ content: { parts: [{ text: 'Remote reply' }] } }] });
  });
  vi.stubGlobal('fetch', remote);
  const connect = (apiKey: string) => request(app).put(endpoint).set('Authorization', auth)
    .send({ apiKey, baseUrl: 'https://example.org', model: 'other' });
  await connect('wrong').expect(400);
  expect(await options(auth)).toBe(false);
  await connect('test-personal-secret').expect(204);
  expect(await options(auth)).toBe(true);
  expect(await options('Bearer ' + second.body.accessToken)).toBe(false);
  await request(app).get('/api/v1/settings/providers').set('Authorization', auth).expect(403);
  const chat = await request(app).post('/api/v1/sessions').set('Authorization', auth)
    .send({ title: 'Test session', provider: 'GEMINI' }).expect(201);
  const stream = await request(app).post('/api/v1/sessions/' + chat.body.session.id + '/stream')
    .set('Authorization', auth).send({ content: 'Hello', provider: 'GEMINI' }).expect(200);
  expect(stream.text).toContain('Remote reply');
  const blueprint = await request(app).post('/api/v1/projects').set('Authorization', auth)
    .send({ ...project, provider: 'GEMINI' }).expect(201);
  expect(blueprint.body.sections[0].content).toContain('Remote reply');
  expect(JSON.stringify(db.data)).not.toContain('test-personal-secret');
  await request(app).delete(endpoint).set('Authorization', auth).expect(204);
  expect(await options(auth)).toBe(false);
});

it.each([
  ['API_KEY_HTTP_REFERRER_BLOCKED', 'browser-restricted'],
  ['API_KEY_SERVICE_BLOCKED', 'API restrictions'],
  ['SERVICE_DISABLED', 'Enable the Generative Language API'],
  ['API_KEY_IP_ADDRESS_BLOCKED', 'outbound IP'],
  ['PERMISSION_DENIED', 'project status'],
])('explains Gemini 403 %s without exposing upstream data', async (reason, hint) => {
  vi.stubGlobal('fetch', async () => Response.json({
    error: { message: 'private-key-value', details: [{ reason }] },
  }, { status: 403 }));
  const result = await getAIProvider('GEMINI').testConnection({ provider: 'GEMINI', apiKey: 'private-key-value' });
  expect(result.ok).toBe(false);
  expect(result.message).toContain(hint);
  expect(result.message).not.toContain('private-key-value');
});

it.each(['OPENAI', 'ANTHROPIC', 'GEMINI', 'AZURE_OPENAI', 'OLLAMA', 'LM_STUDIO'] as const)(
  'uses %s for chat and blueprint assessment',
  async (provider) => {
    const text = 'Remote assessment';
    const result = {
      ANTHROPIC: { content: [{ text }] },
      GEMINI: { candidates: [{ content: { parts: [{ text }] } }] },
      OLLAMA: { message: { content: text } },
    };
    const response = provider === 'ANTHROPIC' || provider === 'GEMINI' || provider === 'OLLAMA'
      ? result[provider] : { choices: [{ message: { content: text } }] };
    const fetchMock = vi.fn(async (_url: string, _options: RequestInit) => Response.json(response));
    vi.stubGlobal('fetch', fetchMock);
    upsertProviderConfig('u', {
      provider,
      apiKey: ['OLLAMA', 'LM_STUDIO'].includes(provider) ? undefined : 'test-key',
      baseUrl: provider === 'AZURE_OPENAI' ? 'https://example.openai.azure.com' : undefined,
      deploymentName: 'example-deployment',
    });
    const cfg = resolveRuntimeConfig('u', provider);
    const chat = await getAIProvider(provider).generateChatResponse(
      { messages: [{ role: 'user', content: 'Hello' }] }, cfg,
    );
    expect(chat.content).toBe(text);
    const workspace = await generateBlueprintForProject(project, 'u', 'USER', provider);
    expect(workspace.blueprint?.providerUsed).toBe(provider);
    expect(workspace.sections[0].content).toContain(text);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    if (provider === 'AZURE_OPENAI') {
      expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).model).toBe('example-deployment');
    }
  },
);

it('recognizes a Render key without disclosing it or routing it to a user endpoint', () => {
  config.OPENAI_API_KEY = 'server-only-secret';
  upsertProviderConfig('u', { provider: 'OPENAI', baseUrl: 'https://example.org' });
  const view = listProviderConfigs('u').find(p => p.type === 'OPENAI');
  expect(view).toMatchObject({ hasApiKey: true, isEnabled: true, baseUrl: 'https://api.openai.com/v1' });
  expect(JSON.stringify(view)).not.toContain(config.OPENAI_API_KEY);
});

it('reports missing credentials and remote failures without creating offline projects', async () => {
  config.OPENAI_API_KEY = undefined;
  const remote = vi.fn(async () => new Response('private upstream details', { status: 429 }));
  vi.stubGlobal('fetch', remote);
  const generate = () => generateBlueprintForProject(project, 'u', 'USER', 'OPENAI');
  await expect(generate()).rejects.toThrow('API key');
  expect(remote).not.toHaveBeenCalled();
  config.OPENAI_API_KEY = 'test';
  await expect(generate()).rejects.toThrow('HTTP 429');
  expect(db.data.projects).toHaveLength(0);
});
