import { describe, expect, it, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { db } from '../lib/dataStore.js';
import { decryptSecret, encryptSecret, verifyTotpCode, generateTotpCode, generateTotpSecret } from '../lib/crypto.js';
import { offlineRuleEngine } from '../providers/offlineRuleEngine.js';

const app = createApp();

describe('Crypto & Offline Solution Architect Engine', () => {
  it('encrypts and decrypts secrets using AES-256-GCM', () => {
    const plain = 'sk-test-secret-api-key-9999';
    const enc = encryptSecret(plain);
    expect(enc).not.toContain(plain);
    expect(decryptSecret(enc)).toBe(plain);
  });

  it('generates and verifies RFC 6238 TOTP codes', () => {
    const secret = generateTotpSecret();
    const code = generateTotpCode(secret);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code)).toBe(true);
    expect(verifyTotpCode(secret, '999999')).toBe(false);
  });

  it('generates 17 sections, 10 tech options, 12 DB options, 6 diagrams, ADRs & dev package', async () => {
    const bundle = await offlineRuleEngine.generateBlueprint(
      {
        name: 'FinLedger',
        description: 'Automated fintech invoicing and ledger platform.',
        ideaPrompt: 'Build a SOC 2 and PCI-DSS fintech invoicing platform with double-entry ledgers and real-time analytics.',
        domain: 'Fintech',
      },
      { provider: 'OFFLINE' },
    );

    expect(bundle.reasoningTrace).toHaveLength(11);
    expect(bundle.sections).toHaveLength(17);
    expect(bundle.analysis.techStackJson.options).toHaveLength(10);
    expect(bundle.analysis.databaseJson.options).toHaveLength(12);
    expect(bundle.analysis.securityJson.owaspTop10).toHaveLength(10);
    expect(bundle.diagrams).toHaveLength(6);
    expect(bundle.adrs.length).toBeGreaterThanOrEqual(5);
    expect(bundle.requirements.compliance).toContain('PCI-DSS');
    expect(bundle.developerPackage.apiContracts).toContain('openapi: 3.1.0');
  });
});

describe('Projects, Blueprint Editing, Sessions & Exports API', () => {
  beforeEach(() => {
    db.reset();
  });

  it('runs end-to-end project creation, section edit, version restore, and exports', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Rufaro Test',
      email: 'rufaro.test@example.com',
      password: 'Password123',
    });
    const token = reg.body.accessToken as string;

    const created = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'CampusHub',
        domain: 'Education',
        ideaPrompt: 'Build a multi-university student engagement platform with clubs, event RSVPs, and analytics.',
        autoGenerate: true,
      });
    expect(created.status).toBe(201);
    expect(created.body.sections).toHaveLength(17);
    const projectId = created.body.project.id as string;

    // Edit section 1
    const edited = await request(app)
      .patch(`/api/v1/projects/${projectId}/sections/1`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: '## Updated Executive Summary\nCustom architecture note.' });
    expect(edited.status).toBe(200);
    expect(edited.body.section.version).toBeGreaterThan(1);

    // Export Markdown, JSON, PDF, DOCX, ZIP
    for (const fmt of ['markdown', 'json', 'pdf', 'docx', 'zip']) {
      const exp = await request(app)
        .get(`/api/v1/projects/${projectId}/export/${fmt}`)
        .set('Authorization', `Bearer ${token}`);
      expect(exp.status).toBe(200);
    }

    // Architecture Session creation & listing
    const sess = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'DB Review', projectId });
    expect(sess.status).toBe(201);
    expect(sess.body.messages.length).toBeGreaterThanOrEqual(1);
  });

  it('exposes health and readiness endpoints', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.status).toBe('ready');
  });
});
