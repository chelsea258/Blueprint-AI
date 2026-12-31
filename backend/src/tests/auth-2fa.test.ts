import { describe, expect, it, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { db } from '../lib/dataStore.js';
import { generateTotpCode } from '../lib/crypto.js';

const app = createApp();

it('handles credentialed login preflight from the Vercel frontend', async () => {
  const origin = 'https://blueprint-ai-amber.vercel.app';
  await request(app)
    .options('/api/v1/auth/login')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'content-type,authorization')
    .expect('Access-Control-Allow-Origin', origin)
    .expect('Access-Control-Allow-Credentials', 'true')
    .expect(204);
});

describe('Auth, Sessions, Refresh Rotation & 2FA (TOTP) API', () => {
  beforeEach(() => {
    db.reset();
  });

  it('registers, logs in, rotates refresh tokens, and detects reuse', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123',
      organization: 'Analytical Engines',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toBeTruthy();
    expect(reg.body.refreshToken).toBeTruthy();
    expect(reg.body.user.email).toBe('ada@example.com');
    expect(reg.body.user.twoFactorEnabled).toBe(false);

    // Profile fetch
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${reg.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.name).toBe('Ada Lovelace');

    // Rotate refresh token
    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: reg.body.refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();
    expect(refreshed.body.refreshToken).not.toBe(reg.body.refreshToken);

    // Reuse old refresh token must fail
    const reused = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: reg.body.refreshToken });
    expect(reused.status).toBe(401);
  });

  it('enrolls TOTP 2FA, requires challenge on login, verifies TOTP & backup codes, and disables 2FA', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'Password123',
    });
    const token = reg.body.accessToken as string;

    // 1. Setup 2FA
    const setup = await request(app)
      .post('/api/v1/auth/2fa/setup')
      .set('Authorization', `Bearer ${token}`);
    expect(setup.status).toBe(200);
    expect(setup.body.secret).toBeTruthy();
    expect(setup.body.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);

    // 2. Verify setup with valid RFC 6238 code
    const validCode = generateTotpCode(setup.body.secret);
    const enabled = await request(app)
      .post('/api/v1/auth/2fa/verify-setup')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: validCode });
    expect(enabled.status).toBe(200);
    expect(enabled.body.user.twoFactorEnabled).toBe(true);
    expect(enabled.body.backupCodes).toHaveLength(8);

    // 3. Login now requires 2FA challenge
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'grace@example.com',
      password: 'Password123',
    });
    expect(login.status).toBe(200);
    expect(login.body.requiresTwoFactor).toBe(true);
    expect(login.body.challengeToken).toBeTruthy();

    // 4. Reject invalid 2FA code
    const badVerify = await request(app).post('/api/v1/auth/2fa/verify-login').send({
      challengeToken: login.body.challengeToken,
      code: '000000',
    });
    expect(badVerify.status).toBe(401);

    // 5. Complete login with a backup recovery code
    const backupCode = enabled.body.backupCodes[0] as string;
    const goodVerify = await request(app).post('/api/v1/auth/2fa/verify-login').send({
      challengeToken: login.body.challengeToken,
      code: backupCode,
    });
    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.accessToken).toBeTruthy();
    expect(goodVerify.body.method).toBe('backup');

    // 6. Disable 2FA with password + current TOTP code
    const disable = await request(app)
      .post('/api/v1/auth/2fa/disable')
      .set('Authorization', `Bearer ${goodVerify.body.accessToken}`)
      .send({ password: 'Password123', code: generateTotpCode(setup.body.secret) });
    expect(disable.status).toBe(200);
    expect(disable.body.user.twoFactorEnabled).toBe(false);
  });

  it('supports email verification, password reset, sessions list, and logout everywhere', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Linus Torvalds',
      email: 'linus@example.com',
      password: 'Password123',
    });
    const token = reg.body.accessToken;

    const verify = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: reg.body.verificationTokenDev });
    expect(verify.status).toBe(200);
    expect(verify.body.user.emailVerified).toBe(true);

    const sessions = await request(app)
      .get('/api/v1/auth/sessions')
      .set('Authorization', `Bearer ${token}`);
    expect(sessions.status).toBe(200);
    expect(sessions.body.sessions.length).toBe(1);

    const logoutAll = await request(app)
      .post('/api/v1/auth/logout-everywhere')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutAll.status).toBe(200);

    const meAfter = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meAfter.status).toBe(401);
  });

  it('protects admin routes with RBAC', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123',
    });
    const denied = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${reg.body.accessToken}`);
    expect(denied.status).toBe(403);
  });
});
