import type { GeneratedBlueprintBundle as Bundle } from './types.js';
import type { Assessment } from './assessment.js';

export function dataDesign(a: Assessment, b: Bundle) {
  const { entity } = a.f.domain;
  const table = entity.toLowerCase() + '_records';
  const storage = b.analysis.databaseJson.recommended;
  const relational =
    b.analysis.databaseJson.options.find((x) => x.recommended)?.type === 'Relational' ||
    ['Supabase', 'SQLite'].includes(storage);
  const sql = [
    ...(relational
      ? []
      : ['-- Relational reference for reporting or migration only. Do not apply to ' + storage + '.']),
    ...(storage === 'SQLite' ? ['PRAGMA foreign_keys = ON;'] : []),
    'CREATE TABLE accounts (id VARCHAR(64) PRIMARY KEY, subject_id VARCHAR(128) NOT NULL UNIQUE);',
    'CREATE TABLE ' + table + ' (',
    '  id VARCHAR(64) PRIMARY KEY,',
    '  owner_id VARCHAR(64) NOT NULL REFERENCES accounts(id),',
    '  request_id VARCHAR(64) NOT NULL,',
    '  state VARCHAR(24) NOT NULL,',
    '  version INTEGER NOT NULL CHECK (version > 0),',
    '  updated_at VARCHAR(35) NOT NULL,',
    '  UNIQUE (owner_id, request_id)',
    ');',
    'CREATE INDEX recent_by_owner ON ' + table + ' (owner_id, updated_at, id);',
    'CREATE TABLE audit_events (id VARCHAR(64) PRIMARY KEY, record_id VARCHAR(64) NOT NULL REFERENCES ' +
      table +
      '(id), actor_id VARCHAR(64) NOT NULL REFERENCES accounts(id), action VARCHAR(64) NOT NULL, occurred_at VARCHAR(35) NOT NULL);',
    'CREATE INDEX history_by_record ON audit_events (record_id, occurred_at);',
    'CREATE INDEX history_by_actor ON audit_events (actor_id, occurred_at);',
  ].join('\n');
  return { sql, table, storage, relational };
}

export function apiDesign(entity: string) {
  const path = '/' + entity.toLowerCase() + 's';
  const request = { state: 'submitted' };
  const response = { ...request, id: 'record-1', version: 1 };
  const body = (schema: string, example?: unknown) => ({
    'application/json': { schema: { $ref: '#/components/schemas/' + schema }, example },
  });
  const success = (description: string) => ({ description, content: body('Record', response) });
  const error = (description: string) => ({ description, content: body('Error') });
  const errors = {
    400: error('Invalid input'),
    401: error('Sign in required'),
    403: error('Action denied'),
    429: error('Rate limit exceeded'),
  };
  const spec = {
    openapi: '3.1.0',
    info: { title: entity + ' service', version: '1.0.0' },
    security: [{ bearer: [] }],
    paths: {
      [path]: {
        post: {
          operationId: 'submit' + entity,
          parameters: [
            {
              in: 'header',
              name: 'Idempotency-Key',
              required: true,
              schema: { type: 'string', maxLength: 64, minLength: 1 },
            },
          ],
          requestBody: { required: true, content: body('Submission', request) },
          responses: { 201: success('Created'), 409: error('Key reused with different input'), ...errors },
        },
        get: {
          operationId: 'listVisibleRecords',
          parameters: [{ in: 'query', name: 'cursor', schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'Up to 50 authorized records',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      items: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
                      nextCursor: { type: 'string' },
                    },
                  },
                },
              },
            },
            ...errors,
          },
        },
      },
      [path + '/{id}']: {
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        get: {
          operationId: 'read' + entity,
          responses: { 200: success('Current version'), 404: error('Missing or invisible'), ...errors },
        },
      },
    },
    components: {
      securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } },
      schemas: {
        Submission: {
          type: 'object',
          additionalProperties: false,
          required: ['state'],
          properties: { state: { type: 'string', const: 'submitted' } },
        },
        Record: {
          type: 'object',
          required: ['id', 'state', 'version'],
          properties: {
            id: { type: 'string' },
            state: { type: 'string' },
            version: { type: 'integer', minimum: 1 },
          },
        },
        Error: {
          type: 'object',
          required: ['code', 'message'],
          properties: { code: { type: 'string' }, message: { type: 'string' } },
        },
      },
    },
  };
  return {
    path,
    request,
    response,
    contract: JSON.stringify(spec, null, 2),
    errors: Object.entries({
      ...errors,
      404: error('Missing or invisible'),
      409: error('Conflicting replay'),
    }).map(([n, e]) => n + ' — ' + e.description),
  };
}

export function visuals(a: Assessment, b: Bundle) {
  const { actor, entity, integration } = a.f.domain;
  const { recommendedFrontend: ui, recommendedBackend: service } = b.analysis.techStackJson;
  const store = b.analysis.databaseJson.recommended;
  const local = a.f.local;
  const context =
    'flowchart LR\n User["' +
    actor +
    '"] --> System["' +
    entity +
    ' workflow"]\n Operator --> System\n System --> Partner["' +
    integration +
    '"]';
  const level1 =
    'C4Context\n  Person(user, "' +
    actor +
    '")\n  System(app, "' +
    entity +
    ' workspace")\n  System_Ext(partner, "' +
    integration +
    '")\n  Rel(user, app, "Submits and tracks records")\n  Rel(app, partner, "Reconciles outcomes")';
  const level2 =
    'C4Container\n Person(user, "' +
    actor +
    '")\n System_Boundary(app, "' +
    entity +
    ' workspace") {\n Container(ui, "Client", "' +
    ui +
    '")\n Container(api, "Application", "' +
    service +
    '")\n ContainerDb(db, "Records", "' +
    store +
    '")\n }\n Rel(user, ui, "Interacts")\n Rel(ui, api, "' +
    (local ? 'Local calls' : 'HTTPS') +
    '")\n Rel(api, db, "Reads and commits")';
  const state =
    'stateDiagram-v2\n [*] --> Draft\n Draft --> Submitted: validate\n Submitted --> Accepted: approve\n Submitted --> Rejected: decline\n Rejected --> Draft: revise\n Accepted --> [*]';
  const classes =
    'classDiagram\n Account "1" --> "*" ' +
    entity +
    ' : owns\n ' +
    entity +
    ' "1" --> "*" AuditEvent : records\n class ' +
    entity +
    ' {\n +String id\n +int version\n +submit()\n }';
  const api =
    'sequenceDiagram\n participant Client\n participant Policy\n participant Service\n participant Store\n Client->>Policy: Submit ' +
    entity +
    ' with request key\n alt Unauthorized\n Policy-->>Client: Reject\n else Allowed\n Policy->>Service: Validated owner\n Service->>Store: Commit once and audit\n Store-->>Service: Saved version\n Service-->>Client: Receipt\n end';
  const auth =
    'sequenceDiagram\n participant Client\n participant Identity\n participant App\n Client->>Identity: Sign in with PKCE\n Identity-->>Client: Authorization code\n Client->>App: Code and state\n App->>Identity: Exchange code with verifier\n Identity-->>App: Identity claims\n App-->>Client: Scoped session';
  const infra = local
    ? 'flowchart LR\n Device --> EncryptedStore --> Backup'
    : 'flowchart LR\n Edge --> Application --> PrivateStore\n Application --> Telemetry\n PrivateStore --> EncryptedBackup';
  const extra = { context, level1, level2, state, classes, api, auth, infra };
  const titles = {
    context: 'System Context',
    level1: 'C4 Level 1',
    level2: 'C4 Level 2',
    state: 'Record lifecycle',
    classes: 'Domain Model',
    api: 'API interaction',
    auth: 'Authentication',
    infra: 'Infrastructure',
  };
  for (const key of Object.keys(extra) as (keyof typeof extra)[])
    b.diagrams.push({
      diagramType: key,
      title: titles[key],
      description: entity + ' design proposal',
      mermaidCode: extra[key],
    });
  return extra;
}

export function buildFiles(b: Bundle, sql: string, contract: string) {
  const pkg = b.developerPackage;
  pkg.apiContracts = contract;
  pkg.databaseSql = sql;
  pkg.folderStructure += [
    '',
    '  client/src/',
    '    routes/',
    '    features/submission/',
    '    components/',
    '    state/',
    '  service/src/',
    '    identity/',
    '    policies/',
    '    repositories/',
    '    jobs/',
    '    audit/',
    '  database/schema.sql',
    '  docs/openapi.yaml',
    '  docs/tasks.md',
    '  compose.yaml',
    '  .github/workflows/ci.yml',
  ].join('\n');
  pkg.compose = [
    'services:',
    '  api:',
    '    build: ./service',
    '    env_file: .env',
    '    ports: ["127.0.0.1:8080:8080"]',
    '  client:',
    '    build: ./client',
    '    depends_on: [api]',
    '    ports: ["127.0.0.1:3000:3000"]',
  ].join('\n');
  pkg.pipeline = [
    'name: Validate architecture implementation',
    'on: [push, pull_request]',
    'permissions:',
    '  contents: read',
    'jobs:',
    '  verify:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - uses: actions/checkout@v4',
    '      - run: cp .env.example .env',
    '      - run: docker compose config -q',
    '      - run: docker compose build',
    '      - run: sh scripts/test-contracts.sh',
    '      - run: sh scripts/test-access.sh',
  ].join('\n');
  pkg.tasks = pkg.sprintBreakdown
    .map(
      (s) =>
        '## Sprint ' +
        s.sprint +
        ' — ' +
        s.title +
        '\n' +
        s.goals.map((g, i) => '- [ ] ' + g + '\n  - Acceptance: ' + s.deliverables[i]).join('\n'),
    )
    .join('\n\n');
  pkg.readme +=
    '\n\n## Implementation prerequisites\nThese are design templates. Supply client and service Dockerfiles (ports 3000 and 8080), scripts/test-contracts.sh and scripts/test-access.sh. Configure .env from .env.example outside version control. Provision storage separately. Use Compose for web integration testing only. Native clients require a device build. Check database/schema.sql for dialect and applicability before use. The OpenAPI contract covers the initial submission and read workflow.';
}
