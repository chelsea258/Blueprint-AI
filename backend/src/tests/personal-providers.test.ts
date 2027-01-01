import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { db } from '../lib/dataStore.js';

beforeEach(() => db.reset());
afterEach(() => vi.unstubAllGlobals());

it.each([
  ['OPENROUTER', 'openrouter/free', 'https://openrouter.ai/api/v1/chat/completions'],
  ['OPENAI', 'gpt-4o-mini', 'https://api.openai.com/v1/chat/completions'],
  ['ANTHROPIC', 'claude-sonnet-4-6', 'https://api.anthropic.com/v1/messages'],
  [
    'GEMINI',
    'test-model',
    'https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent',
  ],
])(
  'keeps a personal %s model and key scoped across chat and automatic generation',
  async (provider, model, endpoint) => {
    const app = createApp();
    const credentials = { email: 'member@example.com', password: 'TestPassword777' };
    const first = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Member', ...credentials })
      .expect(201);
    const second = await request(app).post('/api/v1/auth/login').send(credentials).expect(200);
    const token = 'Bearer ' + first.body.accessToken;
    const url = '/api/v1/settings/personal-providers/' + provider;
    const options = async (auth: string) => {
      const response = await request(app)
        .get('/api/v1/settings/provider-options')
        .set('Authorization', auth)
        .expect(200);
      expect(response.text).not.toContain('session-only-secret');
      return response.body.providers.find((p: { type: string }) => p.type === provider);
    };
    const calls = vi.fn(async (target: string, init: RequestInit) => {
      expect(target).toBe(endpoint);
      const headers = new Headers(init.headers);
      const key =
        headers.get('x-api-key') ||
        headers.get('x-goog-api-key') ||
        headers.get('Authorization')?.replace('Bearer ', '');
      if (key !== 'session-only-secret') return new Response('', { status: 403 });
      if (provider !== 'GEMINI') expect(JSON.parse(String(init.body)).model).toBe(model);
      const text = 'Provider assessment';
      return Response.json({
        choices: [{ message: { content: text } }],
        content: [{ text }],
        candidates: [{ content: { parts: [{ text }] } }],
      });
    });
    vi.stubGlobal('fetch', calls);
    await request(app)
      .put('/api/v1/settings/personal-providers/OLLAMA')
      .set('Authorization', token)
      .send({ apiKey: 'invalid' })
      .expect(400);
    const connect = (apiKey: string) =>
      request(app)
        .put(url)
        .set('Authorization', token)
        .send({ apiKey, model, baseUrl: 'https://unexpected.example.org' });
    await connect('session-only-secret').expect(204);
    await connect('invalid').expect(400);
    expect(await options(token)).toMatchObject({ personalModel: model, isEnabled: true });
    expect((await options('Bearer ' + second.body.accessToken)).personalModel).toBeUndefined();
    await request(app)
      .patch('/api/v1/auth/profile')
      .set('Authorization', token)
      .send({ preferredProvider: provider })
      .expect(200);
    const chat = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', token)
      .send({ title: 'Travel' })
      .expect(201);
    const stream = await request(app)
      .post('/api/v1/sessions/' + chat.body.session.id + '/stream')
      .set('Authorization', token)
      .send({
        content:
          'Tourism bookings for 1000 users, 50 concurrent, $200/month, 3 developers in AWS within 8 weeks.',
      })
      .expect(200);
    expect(stream.text).toContain('Architecture generated');
    expect(db.data.blueprints[0].providerUsed).toBe(provider);
    expect(db.data.blueprintSections).toHaveLength(52);
    expect(db.data.blueprintSections[0].content).toContain('Provider assessment');
    expect(JSON.stringify(db.data)).not.toContain('session-only-secret');
    expect(calls).toHaveBeenCalledTimes(4);
    await request(app).delete(url).set('Authorization', token).expect(204);
    expect((await options(token)).personalModel).toBeUndefined();
  },
);
