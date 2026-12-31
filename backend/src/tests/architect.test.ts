import { describe, it, expect, vi, afterEach } from 'vitest';
import { assess, discover } from '../providers/assessment.js';
import { buildBlueprint } from '../providers/blueprint.js';
import { consultation } from '../providers/guidance.js';
import { getAIProvider } from '../providers/registry.js';
import { classify } from '../providers/knowledge.js';

const brief = (ideaPrompt: string, domain = 'SaaS') => ({
  name: 'Test',
  domain,
  ideaPrompt,
  description: '',
});
const chat = (...turns: string[]) =>
  consultation({ messages: turns.map((content) => ({ role: 'user', content })) });

describe('Architect evaluation', () => {
  it('asks questions without prescribing a stack when the goal is vague', () => {
    const { content } = chat('Build me an app');
    expect(content).toContain('Who performs');
    expect(content).not.toMatch(/PostgreSQL|React|Django/);
  });
  it('keeps the declared domain ahead of secondary integrations', () => {
    expect(discover(brief('Payments and AI billing for patient records', 'Healthcare')).domain.name).toBe(
      'Healthcare',
    );
    expect(classify('Email is live for a retail store').matches).not.toContain('AI');
    expect(classify('Train drivers to maintain rail vehicles').matches).not.toContain('FinTech');
  });
  it.each([
    'Healthcare',
    'Banking',
    'Education',
    'Agriculture',
    'E-Commerce',
    'Government',
    'Manufacturing',
    'Telecommunications',
    'IoT',
    'AI',
    'FinTech',
    'Logistics',
    'Tourism',
    'Real Estate',
    'Gaming',
  ])('recognizes %s', (domain) => {
    expect(classify(domain).name.toLowerCase()).toEqual(domain.toLowerCase());
  });
  it('updates estimates and questions from user turns only', () => {
    const first = chat('A job portal for students');
    expect(first.content).toContain('employers');
    expect(first.content).toContain('CVs');
    const follow = chat(
      'A job portal for students',
      'Employers register. Students upload CVs. 50,000 users, 200 concurrent. 4 developers. $200/month',
      'Actually 1200 concurrent. What will it cost?',
    );
    expect(follow.a.f.concurrent).toBe(1200);
    expect(follow.a.f.users).toBe(50000);
    expect(follow.a.f.confidence).toBeGreaterThan(first.a.f.confidence);
    expect(follow.content).not.toContain('Do employers');
    expect(follow.content).toContain('Bandwidth');
    expect(
      consultation({
        messages: [
          { role: 'assistant', content: '1 million users' },
          { role: 'user', content: 'An education portal' },
        ],
      }).a.f.users,
    ).toBeUndefined();
  });
  it('separates recruitment from enrollment and respects known CV uploads', () => {
    const c = chat('Students upload CVs and employers can post jobs');
    expect(c.content).not.toMatch(/enrollment|Will students upload/);
    expect(c.content).toContain('Quarantine');
  });
  it('challenges SQLite for shared writes but permits standalone use', () => {
    const social = chat('I want a social network using SQLite with 100k users');
    expect(social.content).toContain('SQLite serializes writes');
    expect(social.a.database.recommended).not.toBe('SQLite');
    expect(social.a.f.knowledge.some((k) => k.id === 'feeds')).toBe(true);
    const local = buildBlueprint(brief('Offline single-user farm notebook'));
    expect(local.analysis.databaseJson.recommended).toBe('SQLite');
    expect(local.analysis.costsJson.monthlyTotal).toBe(0);
    expect(local.developerPackage.databaseSchema).toContain('"sqlite"');
    expect(JSON.stringify(local.diagrams)).not.toContain('PostgreSQL');
  });
  it.each([
    ['1 million IoT devices sending telemetry', 'Event-driven ingestion', 'Cassandra'],
    [
      'Global banking with multi-region active-active writes, 20 engineers, independent teams',
      'Microservices',
      'CockroachDB',
    ],
    ['A seasonal tourism portal with sporadic reservations', 'Serverless', 'MySQL'],
    ['Government records in Azure using Microsoft identity', 'Modular monolith', 'SQL Server'],
    ['A social network with multi-hop graph traversal', 'Modular monolith', 'Neo4j'],
  ])('carries %s decisions across outputs', (idea, arch, storage) => {
    const project = brief(idea);
    const a = assess(project);
    const b = buildBlueprint(project, a);
    expect(a.architecture.name).toBe(arch);
    expect(a.database.recommended).toBe(storage);
    expect(b.adrs[0].chosenSolution).toBe(arch);
    expect(b.adrs[3].chosenSolution).toBe(storage);
    expect(b.diagrams[0].mermaidCode).toContain(storage);
    expect(b.developerPackage.readme).toContain(storage);
    expect(b.sections).toHaveLength(17);
    expect(b.sections[6].slug).toBe('user-stories');
    expect(b.sections[8].content).toContain(storage);
    expect(b.analysis.securityJson.owaspTop10.every((x) => x.status === 'Planned')).toBe(true);
    expect(a.scale).toHaveLength(5);
    expect(a.costs.breakdown.reduce((n, c) => n + c.annual, 0)).toBe(a.costs.monthlyTotal * 12);
  });
  it('changes the recommendation when maintenance capacity changes', () => {
    const small = assess(brief('A small MVP for 1000 users with 2 developers and $40/month'));
    const big = assess(brief('A portal for 1 million users, independent teams of 20 developers'));
    expect(small.architecture.name).not.toBe(big.architecture.name);
    expect(small.costs.monthlyTotal).toBeLessThan(big.costs.monthlyTotal);
    expect(small.risks.join(' ')).toContain('exceeds');
  });
});

describe('OpenRouter transport', () => {
  afterEach(() => vi.unstubAllGlobals());
  const provider = getAIProvider('OPENROUTER');
  const config = {
    provider: 'OPENROUTER' as const,
    apiKey: 'test-only',
    baseUrl: 'https://example.invalid',
    model: 'openrouter/free',
  };
  it('uses a pinned endpoint and applies validated review notes to matching sections', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary: 'Review',
                observations: [
                  { signal: 'bursty', quote: 'Patient portal for clinicians with a sudden yearly rush' },
                  { signal: 'offline', quote: 'not in the source document' },
                ],
                requirements: [{ goal: 'Update consent', acceptance: 'Reject stale consent changes' }],
                findings: [{ section: 11, note: 'Check consent withdrawal' }],
              }),
            },
          },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const b = await provider.generateBlueprint(
      brief('Patient portal for clinicians with a sudden yearly rush'),
      config,
    );
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(JSON.parse(String(init.body)).model).toBe('openrouter/free');
    expect(String(init.body)).toContain('references');
    expect(b.adrs[0].chosenSolution).toBe('Serverless');
    expect(b.developerPackage.testingPlan).toContain('Reject stale consent changes');
    expect(b.sections[10].content).toContain('Check consent withdrawal');
    expect(b.developerPackage.technicalDocs).toContain('Check consent withdrawal');
  });
  it('rejects out-of-range review records', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({
        choices: [{ message: { content: '{"summary":"ok","findings":[{"section":50,"note":"foo"}]}' } }],
      }),
    );
    await expect(provider.generateBlueprint(brief('Clinic'), config)).rejects.toThrow(
      'Invalid architecture review',
    );
  });
});
