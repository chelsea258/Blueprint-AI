import type { Assessment } from './assessment.js';
import type { ProjectContext, GeneratedBlueprintBundle as Bundle } from './types.js';

export function slugifyProject(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'project'
  );
}
export function generateDeveloperPackage(
  project: ProjectContext,
  a: Assessment,
  r: Bundle['requirements'],
  adrs: Bundle['adrs'],
): Bundle['developerPackage'] {
  const { f, architecture, tech, database } = a;
  const { workflow, entity, integration, risk } = f.domain;
  const path = '/' + entity.toLowerCase() + 's';
  const provider = (
    {
      PostgreSQL: 'postgresql',
      Supabase: 'postgresql',
      MySQL: 'mysql',
      'SQL Server': 'sqlserver',
      CockroachDB: 'cockroachdb',
      SQLite: 'sqlite',
      MongoDB: 'mongodb',
    } as Record<string, string>
  )[database.recommended];
  const id =
    provider === 'mongodb' ? '@id @default(auto()) @map("_id") @db.ObjectId' : '@id @default(uuid())';
  const databaseSchema = provider
    ? 'datasource db {\n  provider = "' +
      provider +
      '"\n  url = env("DATABASE_URL")\n}\n\nmodel ' +
      entity +
      ' {\n  id String ' +
      id +
      '\n  ownerId String\n  requestId String\n  version Int @default(1)\n  updatedAt DateTime @updatedAt\n  @@unique([ownerId, requestId])\n  @@index([ownerId, updatedAt])\n}\n'
    : 'Logical ' +
      database.recommended +
      ' model for ' +
      entity +
      '\nKey: ownerId + requestId\nFields: id, version, updatedAt, state\nAccess path: ownerId by descending updatedAt\n' +
      database.whyItWins;
  const apiContracts =
    'openapi: 3.1.0\ninfo:\n  title: ' +
    JSON.stringify(project.name) +
    '\n  version: "1.0.0"\npaths:\n  ' +
    path +
    `:
    post:
      summary: Submit ${entity}
      security:
        - bearer: []
      parameters:
        - in: header
          name: Idempotency-Key
          required: true
          schema: { type: string }
      requestBody:
        required: true
        content:
          application/json:
            schema: { type: object }
      responses:
        '201': { description: Created }
        '403': { description: Forbidden }
        '409': { description: Conflicting request }
components:
  securitySchemes:
    bearer:
      type: http
      scheme: bearer
`;
  const weeks = r.timeline.targetWeeks;
  const gates = [
    workflow,
    'Enforce owner checks for ' + entity,
    ...f.capabilities.map((c) => c.title),
    'Connect ' + integration,
    risk,
    'Test peak traffic and restore backups',
    'Rehearse deployment and rollback',
  ];
  const count = Math.min(8, gates.length, Math.ceil(weeks / 2));
  const sprintBreakdown = Array.from({ length: count }, (_, i) => {
    const goals = gates.slice(
      Math.floor((i * gates.length) / count),
      Math.floor(((i + 1) * gates.length) / count),
    );
    return {
      sprint: i + 1,
      title: goals[0],
      duration: Math.floor(((i + 1) * weeks) / count) - Math.floor((i * weeks) / count) + ' weeks',
      goals,
      deliverables: goals.map((g) => 'Demonstration and acceptance test: ' + g),
    };
  });
  const stack = [tech.recommendedFrontend, tech.recommendedBackend, database.recommended].join(' / ');
  return {
    databaseSchema,
    apiContracts,
    sprintBreakdown,
    folderStructure:
      slugifyProject(project.name) +
      '/\n  client/  # ' +
      tech.recommendedFrontend +
      '\n  service/  # ' +
      tech.recommendedBackend +
      '\n    domain/' +
      entity +
      '/\n    adapters/\n  contracts/\n  tests/\n  operations/',
    envVariables: 'DATABASE_URL=\nIDENTITY_ISSUER=\nINTEGRATION_URL=\n',
    readme:
      '# ' +
      project.name +
      '\n\n' +
      workflow +
      '\n\n' +
      stack +
      '\n\n' +
      architecture.name +
      '. ' +
      architecture.good,
    setupGuide:
      'Provision ' +
      database.recommended +
      ' for development. Configure the identity issuer and a sandbox for ' +
      integration +
      '. Implement ' +
      path +
      ' in ' +
      tech.recommendedBackend +
      ' and verify with ' +
      tech.recommendedFrontend +
      '.',
    devPlan: sprintBreakdown.map((s) => 'Sprint ' + s.sprint + ': ' + s.goals.join('. ')).join('\n\n'),
    testingPlan:
      'Test ' +
      workflow.toLowerCase() +
      '. Replay duplicate request IDs and deny access by another owner. Simulate loss of ' +
      integration +
      '. Run at ' +
      r.performance[0] +
      ' and verify recovery.',
    deploymentGuide:
      r.deployment.strategy +
      ' — ' +
      architecture.name +
      '. Verify backup recovery for ' +
      database.recommended +
      ' before a pilot. Roll back on elevated write errors or lost ' +
      entity +
      ' updates.',
    cicdGuide:
      'Run contract, authorization and migration tests against ' +
      database.recommended +
      '. Promote the same signed artifact from staging and verify ' +
      path +
      '.',
    handoffDoc:
      'Assign owners for ' +
      integration +
      ' reconciliation and ' +
      database.recommended +
      ' recovery. Track failed writes and ' +
      entity +
      ' latency. ' +
      risk +
      '.',
    technicalDocs: adrs
      .map((x) => x.title + ' — ' + x.decision + '. ' + x.consequences.negative.join('. '))
      .join('\n\n'),
  };
}
