import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { config } from '../lib/config.js';
import { db } from '../lib/dataStore.js';
import { getAIProvider, resolveRuntimeConfig } from '../providers/registry.js';
import { listProviderConfigs, upsertProviderConfig } from '../services/settings.service.js';
import { generateBlueprintForProject } from '../services/blueprint.service.js';

const key = config.OPENAI_API_KEY;
const project = { name: 'Planner', domain: 'SaaS', ideaPrompt: 'Plan weekly tasks for teams' };
beforeEach(() => db.reset());
afterEach(() => {
  config.OPENAI_API_KEY = key;
  vi.unstubAllGlobals();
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
