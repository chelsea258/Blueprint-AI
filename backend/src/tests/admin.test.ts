import { afterEach, beforeEach, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { db } from '../lib/dataStore.js';
import { config } from '../lib/config.js';
import { ensureSeedData } from '../services/seed.service.js';

const app = createApp();
const original = { ...config };
const password = 'TestingOnly-Password89';
const email = 'owner@example.com';
const register = (address: string) => request(app).post('/api/v1/auth/register')
  .send({ name: 'Test Person', email: address, password, role: 'ADMIN' });
const login = (address: string) => request(app).post('/api/v1/auth/login').send({ email: address, password });

beforeEach(() => {
  db.reset();
  config.INITIAL_ADMIN_EMAIL = email;
  config.INITIAL_ADMIN_PASSWORD = password;
});
afterEach(() => { Object.assign(config, original); });

it('creates one administrator, ignores role injection and enforces suspension and provider permissions', async () => {
  const user = (await register('person@example.com').expect(201)).body;
  expect(user.user.role).toBe('USER');
  const token = 'Bearer ' + user.accessToken;
  await ensureSeedData();
  await ensureSeedData();
  expect(db.data.users.filter(u => u.role === 'ADMIN')).toHaveLength(1);
  const owner = (await login(email).expect(200)).body;
  expect(owner.user).toMatchObject({ role: 'ADMIN', emailVerified: true });
  const admin = 'Bearer ' + owner.accessToken;
  await request(app).get('/api/v1/admin/overview').set('Authorization', admin).expect(200);
  const providers = '/api/v1/settings/providers';
  await request(app).get(providers).set('Authorization', admin).expect(200);
  await request(app).get(providers).set('Authorization', token).expect(403);
  await request(app).put(providers).set('Authorization', token).send({ provider: 'OPENAI' }).expect(403);
  await request(app).post(providers + '/GEMINI/test').set('Authorization', token).expect(403);
  const options = await request(app).get('/api/v1/settings/provider-options').set('Authorization', token).expect(200);
  expect(options.body.providers[0]).not.toHaveProperty('baseUrl');
  const suspend = (auth: string, id: string, suspended: boolean) =>
    request(app).patch('/api/v1/admin/users/' + id + '/suspension').set('Authorization', auth).send({ suspended });
  await suspend(token, owner.user.id, true).expect(403);
  await suspend(admin, owner.user.id, true).expect(403);
  await suspend(admin, user.user.id, true).expect(204);
  await login(user.user.email).expect(401);
  await request(app).get('/api/v1/auth/me').set('Authorization', token).expect(401);
  await suspend(admin, user.user.id, false).expect(204);
  await login(user.user.email).expect(200);
  await request(app).get('/api/v1/auth/me').set('Authorization', token).expect(401);
});

it('retires previous demo accounts and revokes their active sessions', async () => {
  const legacy = (await register('admin@blueprintai.dev')).body;
  db.data.users[0].role = 'ADMIN';
  await ensureSeedData();
  await login(legacy.user.email).expect(401);
  await request(app).get('/api/v1/admin/overview').set('Authorization', 'Bearer ' + legacy.accessToken).expect(401);
  expect(db.data.users.filter(u => u.role === 'ADMIN').map(u => u.email)).toEqual([email]);
});

it('never seeds a default password or promotes an existing registration', async () => {
  config.INITIAL_ADMIN_EMAIL = config.INITIAL_ADMIN_PASSWORD = undefined;
  await ensureSeedData();
  expect(db.data.users).toHaveLength(0);
  await register(email);
  config.INITIAL_ADMIN_EMAIL = email;
  config.INITIAL_ADMIN_PASSWORD = password;
  await expect(ensureSeedData()).rejects.toThrow('already belongs');
  expect(db.data.users[0].role).toBe('USER');
});
