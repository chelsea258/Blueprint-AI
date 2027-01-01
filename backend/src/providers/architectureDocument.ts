import type { GeneratedBlueprintBundle as Bundle, GeneratedSection } from './types.js';
import type { Assessment } from './assessment.js';
import { list } from './guidance.js';
import { apiDesign, buildFiles, dataDesign, visuals } from './artifacts.js';
import { inspectArchitecture } from './review.js';

const fence = (language: string, value: string) => '~~~' + language + '\n' + value + '\n~~~';
const diagram = (value: string) => fence('mermaid', value);
export const stages = [
  'Requirements',
  'Database',
  'API',
  'Infrastructure',
  'Security',
  'AI',
  'Deployment',
  'Roadmap',
  'Validation',
  'Developer package',
];
export interface GenerationControl {
  signal?: AbortSignal;
  progress?: (stage: string, complete: boolean) => void;
}

export async function expandArchitecture(b: Bundle, a: Assessment, control: GenerationControl = {}) {
  const { f } = a;
  const { entity, actor, workflow, integration, risk } = f.domain;
  const { techStackJson: tech, securityJson: security, performanceJson: perf } = b.analysis;
  const pkg = b.developerPackage;
  const sections: GeneratedSection[] = [];
  const old = (n: number) => b.sections[n - 1].content;
  const chart = (kind: string) => diagram(b.diagrams.find((d) => d.diagramType === kind)!.mermaidCode);
  const stage = async (i: number, work: () => void) => {
    control.signal?.throwIfAborted();
    control.progress?.(stages[i], false);
    await new Promise<void>((resolve) => setImmediate(resolve));
    control.signal?.throwIfAborted();
    work();
    control.progress?.(stages[i], true);
  };
  function add(
    sectionNo: number,
    title: string,
    summary: string,
    design: string,
    reasoning: string,
    tradeoffs: string,
    implementationNotes: string,
  ) {
    // Section confidence is an evidence heuristic, never a measured success rate.
    const gaps: string[] = [];
    if ([3, 19, 34, 44, 49].includes(sectionNo) && !f.local && f.traffic === undefined)
      gaps.push('request rate estimated');
    if ([41, 42, 47].includes(sectionNo) && !f.local && !f.has(/region|residency|on.prem/i))
      gaps.push('placement unconfirmed');
    if ([5, 48].includes(sectionNo) && !f.local && f.budget === undefined) gaps.push('USD ceiling unknown');
    if (sectionNo >= 37 && sectionNo <= 40 && !f.ai) gaps.push('AI scope unconfirmed');
    if (sectionNo === 50 && !f.team) gaps.push('team capacity unconfirmed');
    const confidenceScore = Math.max(0, b.confidenceScore - gaps.length * 8);
    const content = [
      summary,
      '### Reasoning',
      reasoning,
      '### Design',
      design,
      '### Trade-offs',
      tradeoffs,
      '### Implementation notes',
      implementationNotes,
      '**Confidence** ' +
        confidenceScore +
        '/100 · evidence estimate. ' +
        (gaps.length ? gaps.join(', ') + ' (-8 per gap).' : 'Uses project coverage.'),
    ].join('\n\n');
    sections.push({
      sectionNo,
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      summary,
      reasoning,
      design,
      tradeoffs,
      implementationNotes,
      confidenceScore,
      content,
    });
  }
  const arch = b.adrs[0];
  const downside = arch.consequences.negative.join('. ');
  const { path, request, response, contract, errors } = apiDesign(entity);
  const { sql, table, storage, relational } = dataDesign(a, b);
  const v = visuals(a, b);
  const roleRules = list(b.requirements.roles.map((r) => r.name + ' — ' + r.permissions.join(', ')));
  const adapter = 'Use a dedicated adapter for ' + integration + '.';
  await stage(0, () => {
    add(
      1,
      'Executive Summary',
      workflow,
      old(1),
      arch.decision,
      downside,
      'Confirm open assumptions before provisioning infrastructure.',
    );
    add(
      2,
      'Functional Requirements',
      actor + ' workflows',
      old(4),
      'Each behavior needs a verifiable outcome for ' + entity + '.',
      'Prioritize P0 behavior before optional integrations.',
      'Map each requirement ID to an acceptance test.',
    );
    add(
      3,
      'Non Functional Requirements',
      'Provisional service targets',
      old(5),
      'Bound latency and recovery before choosing capacity.',
      'Tighter recovery objectives increase standby cost.',
      'Record a baseline under representative load.',
    );
    add(
      4,
      'Assumptions',
      'Sizing inputs and unresolved decisions',
      list([...f.assumptions, ...f.questions]),
      'Unknown inputs change cost and capacity.',
      'Early estimates can be revised as telemetry arrives.',
      'Assign an owner to each unanswered question.',
    );
    add(
      5,
      'Constraints',
      'Delivery and operating limits',
      old(2) +
        '\n\n' +
        b.requirements.deployment.strategy +
        ' · ' +
        b.requirements.timeline.targetWeeks +
        ' weeks (planning horizon)',
      'Team capacity and hosting limit viable deployment models.',
      downside,
      'Confirm the scope of the first release against the estimate.',
    );
    add(
      6,
      'Risks',
      'Design risks for ' + entity,
      list(b.analysis.risksJson.map((r) => r.title + ' — ' + r.mitigation)),
      risk,
      'Mitigations add delivery work.',
      'Test failure of ' + integration + ' before launch.',
    );
    add(
      7,
      'User Roles',
      'Ownership and review boundaries',
      old(6),
      'Separate data entry from approval and operations.',
      'More roles require explicit provisioning.',
      'Use least privilege and revoke stale grants.',
    );
    add(
      8,
      'User Journeys',
      actor + ' submission and review',
      old(7) + '\n\n' + diagram(v.state),
      'Rejected submissions need a recoverable path.',
      'Revision history increases retained data.',
      'Test retries and concurrent reviews.',
    );
    add(
      9,
      'System Context Diagram',
      entity + ' system boundary',
      diagram(v.context),
      'Only the application controls its own writes.',
      'External availability is outside this boundary.',
      adapter,
    );
    add(
      10,
      'C4 Level 1',
      'People and external systems',
      diagram(v.level1),
      'Distinguish the ' + actor + ' from the external integration.',
      'This view omits internal deployment detail.',
      'Confirm data ownership at each crossing.',
    );
    add(
      11,
      'C4 Level 2',
      'Application containers',
      diagram(v.level2) + '\n\n' + old(8),
      tech.whyItWins,
      downside,
      'Verify each interface with a contract test.',
    );
    add(
      12,
      'Domain Model',
      entity + ' aggregate',
      diagram(v.classes) + '\n\n' + list(b.requirements.businessRules),
      'The aggregate owns state transitions.',
      'A single version simplifies conflict detection but serializes changes.',
      'Reject writes based on an obsolete version.',
    );
  });
  await stage(1, () => {
    add(
      13,
      'ER Diagram',
      'Ownership and audit history',
      chart('erd'),
      'A record needs a stable owner.',
      'Audit history requires a retention policy.',
      'Include audit records in recovery tests.',
    );
    add(
      14,
      'Database Schema',
      storage + ' persistence proposal',
      old(9) + '\n\n' + fence('text', pkg.databaseSchema),
      b.analysis.databaseJson.whyItWins,
      b.analysis.databaseJson.options[0].cons.join('. '),
      'Validate the physical schema against the selected engine.',
    );
    add(
      15,
      'Table Definitions',
      relational
        ? 'Initial SQL migration proposal'
        : 'Reporting reference only. Use native storage for operational data.',
      fence('sql', sql),
      'Separate identities, workflow records and append-only audit events.',
      'Additional joins preserve history.',
      'Apply in an isolated environment. Store timestamps as normalized UTC strings.',
    );
    add(
      16,
      'Relationships',
      'One owner and many audit events per ' + entity,
      'accounts → ' + table + ' → audit_events. Each event also references its actor.',
      'Capture responsibility for delegated changes.',
      'Hard deletion may break traceability.',
      'Use explicit retention and anonymization rules.',
    );
    add(
      17,
      'Primary Keys',
      'Stable identities',
      'Use an application-generated UUID for every id. Deduplicate ' + table + ' on (owner_id, request_id).',
      'Clients can safely retry creation.',
      'Random IDs can reduce index locality.',
      'Verify two identical requests produce one receipt.',
    );
    add(
      18,
      'Foreign Keys',
      'Prevent orphan records',
      'Check owner_id and actor_id against accounts.id and record_id against ' + table + '.id.',
      'Orphaned records cannot be authorized reliably.',
      'External consistency checks may lag. ',
      relational
        ? 'Test database constraints on delete.'
        : 'Validate keys in the write service and schedule orphan detection.',
    );
    add(
      19,
      'Index Strategy',
      'Owner feeds and event history',
      list(perf.indexes.map((x) => x.reason)) +
        '\n\nUse (owner_id, updated_at, id) for cursor reads and (record_id, occurred_at) for audit replay.',
      'Filtering on ownership limits scans.',
      'Indexes amplify every write.',
      'Measure plans for high-volume owners before adding indexes.',
    );
  });
  await stage(2, () => {
    add(
      23,
      'API Specification',
      'OpenAPI 3.1 submission and read contract',
      fence('json', contract),
      'A shared contract keeps client and service validation aligned.',
      'Versioned clients constrain breaking changes.',
      'Validate the exported specification against server responses.',
    );
    add(
      24,
      'REST Endpoints',
      entity + ' resource routes',
      'POST ' +
        path +
        ' creates a record. GET ' +
        path +
        ' lists visible records. GET ' +
        path +
        '/{id} returns the current version.\n\n' +
        diagram(v.api),
      'Resource IDs allow stable receipts.',
      'Cursor pagination does not support arbitrary page jumps.',
      'Scope every query by authenticated owner. Never trust a client owner ID.',
    );
    add(
      25,
      'Request/Response Examples',
      'Submission example',
      'POST ' +
        path +
        ' with Idempotency-Key: example-1\n\n' +
        fence('json', JSON.stringify(request)) +
        '\n\n201 Created\n\n' +
        fence('json', JSON.stringify(response)),
      'A receipt lets clients resolve uncertain outcomes.',
      'Replay protection requires storing request identity.',
      'Return the previous receipt for an identical retry.',
    );
    add(
      26,
      'Error Codes',
      'Machine-readable failures',
      list(errors) + '\n\n' + fence('json', '{"code":"CONFLICT","message":"Request key already used"}'),
      'Clients must distinguish retryable failures.',
      'Generic public errors need private correlation IDs.',
      'Retry only transient failures with backoff.',
    );
  });
  await stage(3, () => {
    add(
      27,
      'Frontend Architecture',
      tech.recommendedFrontend + ' client',
      tech.whyItWins,
      'The ' + actor + ' needs a predictable submission path.',
      'Client validation cannot enforce security.',
      'Bind inputs to the OpenAPI schema.',
    );
    add(
      28,
      'Component Hierarchy',
      'Workspace navigation',
      'App → SessionGate → Workspace → RecordList / RecordDetail → SubmissionForm → Receipt',
      'Keep the form independent of transport.',
      'Shared controls require stable interfaces.',
      'Test keyboard focus after submit and rejection.',
    );
    add(
      29,
      'Routing',
      'List, detail and creation routes',
      path + ', ' + path + '/new, ' + path + '/:id. Reserve /new before resolving IDs.',
      'Deep links support review handoff.',
      'Shared URLs must not confer access.',
      'Recheck authorization after navigation.',
    );
    add(
      30,
      'State Management',
      'Separate drafts from confirmed records',
      f.offline
        ? 'Persist an encrypted operation log and reconcile versions on reconnect.'
        : 'Keep drafts local. Cache server records by owner and ID and invalidate after writes.',
      'Avoid presenting pending changes as committed.',
      'Optimistic updates need rollback.',
      'Clear private state on sign-out.',
    );
    add(
      31,
      'Backend Modules',
      tech.recommendedBackend + ' module boundaries',
      chart('component') + '\n\nIdentity, ' + entity + ', audit and integrations expose explicit interfaces.',
      arch.decision,
      downside,
      'Prevent adapters importing presentation code.',
    );
    add(
      32,
      'Service Layer',
      'Command handling',
      'Resolve identity → authorize → validate transition → commit record and audit → acknowledge.',
      'Central enforcement avoids inconsistent write rules.',
      'A long transaction increases contention.',
      'Keep network calls outside the commit.',
    );
    add(
      33,
      'Repository Layer',
      storage + ' adapter',
      'Expose findVisible, listByOwner and saveIfVersion. Map conflicts to domain errors.',
      'Keep storage-specific operations behind a port.',
      'Specialized queries can leak persistence details.',
      'Test stale writes and pagination stability.',
    );
    add(
      34,
      'Background Jobs',
      'Reconciliation and recovery',
      list([...perf.backgroundJobs, ...perf.queues.map((q) => q.name + ' — ' + q.retryPolicy)]),
      b.adrs[4].decision,
      b.adrs[4].consequences.negative.join('. '),
      'Track lag, attempt count and failed deliveries.',
    );
    add(
      35,
      'Notification Service',
      f.has(/alert|notif|email|remind/i) ? 'Delivery workflow' : 'Optional delivery extension',
      'Deliver opt-in events after commit. Deduplicate by record, version and recipient.',
      'Notification failure should not lose the submission.',
      'Asynchronous delivery may arrive late.',
      'Suppress sensitive payload fields and honor opt-outs.',
    );
    add(
      36,
      'File Storage',
      f.has(/file|upload|attachment|cvs?\b/i) ? 'Private file handling' : 'Optional file support',
      'Authorize upload → quarantine → scan → publish private object reference.',
      'Keep binary content outside hot record queries.',
      'Object storage adds cleanup and access rules.',
      'Expire grants and reconcile abandoned uploads.',
    );
    add(
      41,
      'Infrastructure Diagram',
      'Runtime trust boundaries',
      diagram(v.infra),
      'Separate public entry points from storage access.',
      'Isolation adds configuration work.',
      'Test denied public storage access.',
    );
  });
  await stage(4, () => {
    add(
      20,
      'Authentication Flow',
      'Proposed identity exchange',
      diagram(v.auth) + '\n\n' + security.authentication,
      'Delegate identity verification and protect code exchange.',
      'External identity availability affects sign-in.',
      'Validate state, issuer and audience. Require step-up verification for privileged actions.',
    );
    add(
      21,
      'Authorization Model (RBAC)',
      'Resource-scoped grants',
      roleRules + '\n\n' + security.authorization,
      'Roles alone do not establish ownership.',
      'Additional policy checks cost lookups.',
      'Deny self-approval and test cross-owner reads.',
    );
    add(
      22,
      'Session Management',
      'Revocation and expiry',
      security.sessions,
      'A revoked grant must not survive indefinitely.',
      'Short sessions interrupt work.',
      'Revoke refresh credentials after sign-out and clear local caches.',
    );
    add(
      46,
      'Security Architecture',
      'Threats and planned controls',
      old(11),
      risk,
      'Audit records must avoid sensitive data.',
      'Review control evidence before claiming coverage.',
    );
  });
  await stage(5, () => {
    const scope = f.ai
      ? 'Proposed model integration'
      : 'Conditional design only. No model dependency is required by the brief.';
    add(
      37,
      'AI Architecture',
      scope,
      f.ai
        ? 'Application → policy gate → model adapter → schema validator → human review.'
        : 'Keep deterministic workflows active and the optional adapter disabled.',
      'Model output can be incorrect.',
      'Inference adds latency, cost and data exposure.',
      'Require approval before any consequential action.',
    );
    add(
      38,
      'Prompt Pipeline',
      scope,
      'Validate input → minimize sensitive data → assemble scoped context → request structured output → validate or reject.',
      'Separate user content from instructions.',
      'Strict validation can reject useful drafts.',
      'Version the prompt and replay a labeled test set.',
    );
    add(
      39,
      'Retrieval Strategy',
      scope,
      'Filter documents by access grants before ranking. Return source IDs and abstain without support.',
      'Retrieval needs auditable evidence.',
      'Narrow retrieval may miss useful context.',
      'Test recall and denial after access changes.',
    );
    add(
      40,
      'Embedding Strategy',
      scope,
      'Benchmark lexical retrieval first. Add versioned embeddings only for a measured semantic recall gap.',
      'Avoid an unproven index cost.',
      'Re-embedding consumes time and storage.',
      'Track document versions and purge deleted vectors.',
    );
  });
  await stage(6, () => {
    add(
      42,
      'Deployment Diagram',
      b.requirements.deployment.strategy,
      chart('deployment') + '\n\n' + old(14),
      arch.decision,
      downside,
      'Exercise rollback in staging.',
    );
    add(
      43,
      'CI/CD Pipeline',
      'Automated delivery gates',
      pkg.cicdGuide,
      'One immutable build reduces release drift.',
      'More gates extend feedback time.',
      'Block promotion on failed contract and authorization tests.',
    );
    add(
      44,
      'Monitoring',
      'Service objectives and alerts',
      old(12),
      'Observe latency and error rates before scaling.',
      'High-cardinality metrics increase spend.',
      'Alert on sustained p95 breaches and job lag.',
    );
    add(
      45,
      'Logging',
      'Correlated audit events',
      'Log request ID, action, outcome, elapsed time and pseudonymous actor. Exclude secrets and raw payloads.',
      'Support reconstruction of disputed changes.',
      'Retention increases privacy exposure.',
      'Test redaction and access restrictions.',
    );
    add(
      47,
      'Disaster Recovery',
      'Restore and reconciliation',
      'Isolate incident → restore encrypted backup → replay verified events → reconcile ' +
        integration +
        ' → reopen writes.',
      'Recovery must preserve ' + entity + ' integrity.',
      'Shorter recovery windows increase standby costs.',
      'Agree RTO and RPO and record the results of a restore drill.',
    );
    add(
      48,
      'Cost Estimates',
      'Illustrative monthly USD costs',
      old(13),
      'Budget against the modeled usage mix.',
      'Actual regional rates and usage may differ.',
      'Replace unit assumptions with quotes and measured volumes.',
    );
    add(
      49,
      'Scalability Plan',
      'Growth scenarios',
      list(b.requirements.scalability),
      b.analysis.reviewJson.scalabilityPrediction.bottleneck,
      'Partitioning complicates cross-record queries.',
      'Benchmark before extracting modules.',
    );
  });
  await stage(7, () => {
    add(
      50,
      'Implementation Roadmap',
      'Milestones and delivery order',
      pkg.devPlan,
      'Validate ' + workflow.toLowerCase() + ' before broader rollout.',
      'Scope must fit the confirmed team.',
      'Review sprint acceptance tests with ' + actor + '.',
    );
    add(
      51,
      'ADRs (Architecture Decision Records)',
      'Proposed decisions',
      b.adrs
        .map(
          (x) =>
            '#### ' +
            x.adrCode +
            ' ' +
            x.title +
            '\n' +
            x.context +
            '\n\n' +
            x.decision +
            '\n\n' +
            list(x.options.map((o) => o.name + ' — ' + o.summary)),
        )
        .join('\n\n'),
      'Document alternatives before committing.',
      downside,
      'Record owners and revisit triggers before approval.',
    );
    add(
      52,
      'Future Improvements',
      'Deferred decisions',
      old(17),
      'Revisit the design as evidence improves.',
      'Speculative capacity can waste budget.',
      'Prioritize by observed user impact.',
    );
    b.sections = sections.sort((x, y) => x.sectionNo - y.sectionNo);
    if (b.sections.length !== 52 || b.sections.some((s, i) => s.sectionNo !== i + 1))
      throw new Error('Architecture document is incomplete');
  });
  await stage(8, () => {
    const findings = inspectArchitecture(a, b, sql, contract);
    const review =
      '\n\n#### Architecture review\n' +
      list(findings.map((x) => '**' + x.severity + ' · ' + x.area + '** — ' + x.detail + ' ' + x.suggestion));
    const risks = b.sections[5];
    risks.design += review;
    risks.content = risks.content.replace('\n\n### Trade-offs', () => review + '\n\n### Trade-offs');
  });
  await stage(9, () => buildFiles(b, sql, contract));
  return b;
}
