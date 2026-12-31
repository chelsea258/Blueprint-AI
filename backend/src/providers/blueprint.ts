import type { GeneratedBlueprintBundle as Bundle, ProjectContext } from './types.js';
import { assess, type Assessment } from './assessment.js';
import { describe, list, security } from './guidance.js';
import { generateDeveloperPackage } from './devPackageGenerator.js';

function decisions(a: Assessment): Bundle['adrs'] {
  const { f, choices, tech, database, architecture } = a;
  const records: Bundle['adrs'] = [];
  function add(title: string, context: string, options: { name: string; benefit: string; cost: string }[]) {
    const winner = options[0];
    records.push({
      adrCode: 'ADR-00' + (records.length + 1),
      title,
      context,
      status: 'Proposed',
      chosenSolution: winner.name,
      decision: winner.name + ' — ' + winner.benefit,
      options: options.map((o, i) => ({
        name: o.name,
        selected: i === 0,
        summary: o.benefit + '. Trade-off: ' + o.cost,
      })),
      consequences: {
        positive: [winner.benefit],
        negative: [winner.cost],
        neutral: ['Review after load and recovery tests.'],
      },
    });
  }
  add(
    'Service boundaries',
    f.domain.workflow,
    choices.map((c) => ({ name: c.name, benefit: c.why, cost: c.bad })),
  );
  for (const layer of ['Frontend', 'Backend'])
    add(
      layer,
      layer === 'Frontend' ? f.domain.actor + ' workflow' : architecture.scale,
      tech.options
        .filter((t) => t.layer === layer)
        .map((t) => ({ name: t.name, benefit: t.justification, cost: t.cons[0] })),
    );
  if (f.local) {
    const backend = records[2];
    backend.options.forEach((o) => (o.selected = false));
    backend.options.unshift({ name: tech.recommendedBackend, summary: tech.whyItWins, selected: true });
    backend.chosenSolution = tech.recommendedBackend;
    backend.decision = tech.whyItWins;
    backend.consequences.positive = ['No network requirement'];
    backend.consequences.negative = ['Recovery depends on device backups'];
  }
  add(
    'Persistence',
    'Store ' + f.domain.entity + ' under ' + f.assumptions.slice(0, 2).join(', '),
    database.options.map((o) => ({ name: o.name, benefit: o.justification, cost: o.cons[0] })),
  );
  const integration = [
    {
      name: 'Synchronous adapter',
      benefit: 'Immediate acknowledgement with one request',
      cost: 'Availability depends on downstream latency',
    },
    {
      name: 'Transactional outbox',
      benefit: 'Recoverable delivery during outages',
      cost: 'Eventual visibility and duplicate handling',
    },
  ];
  if (f.realtime || f.offline || f.regulated || f.large) integration.reverse();
  add('Integration delivery', 'Coordinate with ' + f.domain.integration, integration);
  add('Access model', f.domain.risk, [
    {
      name: 'Owner and role checks',
      benefit: 'Prevent access across ' + f.domain.actor + ' boundaries',
      cost: 'Requires policy fixtures for every role',
    },
    {
      name: 'Role checks alone',
      benefit: 'Fewer policy branches',
      cost: 'Does not enforce object ownership',
    },
  ]);
  return records;
}

function diagrams(a: Assessment): Bundle['diagrams'] {
  const { f, tech, database, architecture } = a;
  const { actor, entity, integration } = f.domain;
  const service = 'S["' + tech.recommendedBackend + '"]';
  const store = 'D[("' + database.recommended + '")]';
  const client = 'C["' + tech.recommendedFrontend + '"]';
  const extra =
    architecture.name === 'Event-driven ingestion'
      ? 'Q[Ingestion stream] --> '
      : architecture.name === 'Serverless'
        ? 'G[Gateway] --> '
        : f.offline
          ? 'L[Local log] --> '
          : '';
  const entries: [Bundle['diagrams'][number]['diagramType'], string, string][] = [
    [
      'architecture',
      architecture.name,
      'flowchart LR\n A["' +
        actor +
        '"] --> ' +
        client +
        ' --> ' +
        extra +
        service +
        ' --> ' +
        store +
        '\n S --> I["' +
        integration +
        '"]',
    ],
    [
      'deployment',
      'Deployment boundaries',
      'flowchart TB\n ' +
        client +
        ' --> ' +
        extra +
        service +
        '\n S --> ' +
        store +
        '\n D --> B[Encrypted backup]',
    ],
    [
      'component',
      entity + ' components',
      'flowchart LR\n Policy --> ' +
        entity +
        ' --> Repository\n ' +
        entity +
        ' --> Adapter --> I["' +
        integration +
        '"]',
    ],
    [
      'flowchart',
      'Write lifecycle',
      'flowchart TD\n Input --> Authorized{Authorized?}\n Authorized -->|No| Reject\n Authorized -->|Yes| Validate --> ' +
        entity +
        ' --> Audit',
    ],
    [
      'sequence',
      'Submit ' + entity,
      'sequenceDiagram\n participant Client\n participant Service\n participant Store\n Client->>Service: Submit ' +
        entity +
        '\n Service->>Service: Check owner and validate\n Service->>Store: Conditional write\n Store-->>Service: Version\n Service-->>Client: Receipt',
    ],
    [
      'erd',
      'Logical ownership',
      'erDiagram\n ACCOUNT ||--o{ ' +
        entity.toUpperCase() +
        ' : owns\n ' +
        entity.toUpperCase() +
        ' ||--o{ AUDIT_EVENT : records',
    ],
  ];
  return entries.map(([diagramType, title, mermaidCode]) => ({
    diagramType,
    title,
    description: f.domain.workflow,
    mermaidCode,
  }));
}

export function buildBlueprint(project: ProjectContext, a = assess(project)): Bundle {
  const { f, tech, database, architecture, costs, scale, risks } = a;
  const d = describe(a);
  const { actor, workflow, entity, integration, risk } = f.domain;
  const weeks = project.timelineWeeks || (f.lean ? 6 : 12);
  const targetThroughputRps = Math.max(
    1,
    Math.ceil(f.traffic ?? (f.concurrent ?? (f.users || 1000) * 0.05) / 5),
  );
  const latency = f.realtime ? 120 : 350;
  const audit = security(a);
  const goals = [
    workflow,
    'Recover from ' + integration + ' failure without duplicate ' + entity + ' writes',
    risk,
    ...f.domain.related,
    ...f.capabilities.map((c) => c.title),
  ];
  if (f.offline) goals.push('Persist pending edits across restarts and surface sync conflicts');
  const roles = [actor, 'Reviewer', 'Operator'];
  const strategy =
    project.deploymentTarget ||
    (f.local
      ? 'Device install'
      : f.privateHost
        ? 'Private infrastructure'
        : 'Confirm managed hosting and region');
  const requirements: Bundle['requirements'] = {
    users: [project.targetUsers || actor],
    roles: roles.map((name, i) => ({
      name,
      permissions: [['submit own', 'review assigned', 'inspect health'][i]],
      description: ['Owns ' + entity, 'Resolves disputed changes', 'Maintains recovery controls'][i],
    })),
    businessRules: [workflow, risk, 'Repeated request IDs must not create duplicate records'],
    functionalRequirements: goals.map((title, i) => ({
      id: 'FR-' + (i + 1),
      title,
      priority: i < 3 ? 'P0' : 'P1',
      description:
        f.capabilities.find((c) => c.title === title)?.test ||
        [
          'Verify the ' + actor + ' can complete the workflow and invalid transitions fail.',
          'Disconnect the adapter mid-write, retry and verify one durable result.',
          'Review the audit event for a denied request with the data owner.',
        ][i] ||
        'Verify with the domain owner before implementation.',
    })),
    nonFunctionalRequirements: [
      {
        category: 'Performance',
        requirement: 'Provisional p95 response target',
        target: latency + ' ms at ' + targetThroughputRps + ' requests/s',
      },
      {
        category: 'Recovery',
        requirement: 'Restore ' + entity + ' and verify versions',
        target: 'Agree maximum data loss and outage before launch',
      },
      {
        category: 'Access',
        requirement: audit.authorization,
        target: 'Zero unauthorized reads in negative tests',
      },
    ],
    security: [
      audit.authentication,
      audit.authorization,
      audit.encryption,
      audit.secrets,
      audit.rateLimiting,
      audit.sessions,
      audit.validation,
    ],
    performance: [targetThroughputRps + ' requests/s sizing target'],
    scalability: scale,
    compliance: f.compliance,
    budget: {
      tier: costs.tier,
      monthlyRange: 'USD ' + costs.monthlyTotal + ' estimated',
      notes: project.budget || d.cost,
    },
    timeline: {
      targetWeeks: weeks,
      mvpWeeks: Math.ceil(weeks * 0.6),
      phases: Array.from({ length: Math.min(3, weeks) }, (_, i) => ({
        name: ['Validate workflow', 'Build and integrate', 'Rehearse recovery'][i],
        weeks: Math.floor(weeks / 3) + (i < weeks % 3 ? 1 : 0),
      })),
    },
    deployment: {
      strategy,
      regions: [f.distributed ? 'Multiple regions to validate' : 'Location to confirm'],
      environments: ['development', 'staging', 'production'],
    },
  };
  const adrs = decisions(a);
  const asyncDelivery = adrs[4].chosenSolution === 'Transactional outbox';
  const analysis: Bundle['analysis'] = {
    techStackJson: tech,
    databaseJson: database,
    costsJson: costs,
    securityJson: audit,
    performanceJson: {
      estimatedLatencyP50Ms: Math.round(latency / 2),
      estimatedLatencyP95Ms: latency,
      estimatedLatencyP99Ms: latency * 2,
      targetThroughputRps,
      cachingStrategy: [
        {
          layer: 'Read path',
          technology: f.large ? 'Bounded read cache' : 'No shared cache initially',
          ttl: f.large ? '30s for non-sensitive data' : 'None',
          purpose: 'Avoid stale ownership decisions',
        },
      ],
      indexes: [
        {
          table: entity,
          columns: ['ownerId', 'updatedAt'],
          type: 'Logical access path',
          reason: 'List recent records per owner',
        },
      ],
      queues: asyncDelivery
        ? [
            {
              name: entity + ' delivery',
              purpose: integration,
              concurrency: 2,
              retryPolicy: 'Exponential backoff, quarantine after five attempts',
            },
          ]
        : [],
      backgroundJobs: ['Reconcile ' + integration, 'Verify backup integrity'],
      horizontalScaling: scale,
    },
    risksJson: risks.map((title, i) => ({
      id: 'R-' + (i + 1),
      category: title === risk ? 'Security' : 'Technical',
      title,
      description: 'Impact on ' + workflow.toLowerCase(),
      impact: 'High',
      likelihood: 'Medium',
      score: 6,
      mitigation:
        title === risk
          ? audit.authorization
          : title === architecture.bad
            ? architecture.scale
            : title.includes('exceeds')
              ? 'Reprice the minimum release'
              : database.options[0].scaling,
    })),
    reviewJson: {
      overallScore: f.confidence,
      grade: f.confidence >= 90 ? 'A' : f.confidence >= 80 ? 'B+' : f.confidence >= 70 ? 'B' : 'C',
      summary: d.confidence,
      strengths: [architecture.good, database.options[0].pros[0]],
      weaknesses: risks.map((detail, i) => ({
        area: entity,
        severity: 'High',
        detail,
        suggestion: i === 0 ? d.next[0] : architecture.scale,
      })),
      scalabilityPrediction: {
        users1k: scale[1],
        users100k: scale[3],
        users1m: scale[4],
        bottleneck: database.options[0].cons[0],
      },
      suggestedImprovements: d.next,
      readinessChecklist: [...f.questions, 'Test restore and rollback', 'Verify access controls'].map(
        (item) => ({ item, passed: false }),
      ),
    },
  };
  const pkg = generateDeveloperPackage(project, a, requirements, adrs);
  const sections: [string, string][] = [
    ['Executive Summary', [d.business, workflow, d.decision, d.stack, d.cost, d.confidence].join('\n\n')],
    ['Problem Statement', d.business + '\n\n' + list([...f.questions, ...f.assumptions])],
    ['Goals', list(goals)],
    [
      'Functional Requirements',
      list(requirements.functionalRequirements.map((r) => r.id + ' ' + r.title + '. ' + r.description)),
    ],
    [
      'Non Functional Requirements',
      list(requirements.nonFunctionalRequirements.map((r) => r.requirement + ' — ' + r.target)),
    ],
    [
      'User Roles',
      list(requirements.roles.map((r) => r.name + ' — ' + r.permissions.join(', ') + '. ' + r.description)),
    ],
    [
      'User Stories',
      list([
        'As a ' + actor + ', I want a receipt for each ' + entity + ' so I can track its status.',
        'As a reviewer, I need the previous and proposed values to resolve a disputed change.',
        'As an operator, I need to reconcile failed requests to ' +
          integration +
          ' without duplicating writes.',
      ]),
    ],
    [
      'System Architecture',
      list(d.comparison) + '\n\n' + d.decision + '\n\n' + tech.whyItWins + '\n\n' + list(d.evidence),
    ],
    [
      'Database Design',
      database.recommended +
        ' — ' +
        database.whyItWins +
        '\n\n' +
        list(
          database.options.map((o) => o.name + ' — ' + o.justification + '. ' + o.scaling + '. ' + o.cost),
        ),
    ],
    ['API Design', '~~~yaml\n' + pkg.apiContracts + '\n~~~'],
    [
      'Security',
      list([
        ...requirements.security,
        ...audit.recommendations,
        ...audit.owaspTop10.map((o) => o.id + ' ' + o.risk + ' — ' + o.mitigation),
      ]),
    ],
    ['Performance', list([...requirements.performance, ...scale])],
    [
      'Infrastructure',
      strategy +
        '\n\n' +
        d.cost +
        '\n\n' +
        list(costs.breakdown.map((c) => c.category + ' $' + c.monthly + ' — ' + c.notes)),
    ],
    ['Deployment', pkg.deploymentGuide + '\n\n' + pkg.cicdGuide],
    ['Testing', pkg.testingPlan],
    ['Maintenance', pkg.handoffDoc + '\n\n' + list(risks)],
    ['Future Improvements', list([...d.next, ...f.questions])],
  ];
  return {
    confidenceScore: f.confidence,
    reasoningTrace: d.trace,
    requirements,
    requirementsSummary: workflow + '. ' + d.confidence,
    sections: sections.map(([title, content], i) => ({
      sectionNo: i + 1,
      slug: title.toLowerCase().replaceAll(' ', '-'),
      title,
      summary: content.slice(0, 150),
      content,
    })),
    analysis,
    adrs,
    diagrams: diagrams(a),
    developerPackage: pkg,
  };
}
