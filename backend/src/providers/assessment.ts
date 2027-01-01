import type { ProjectContext } from './types.js';
import { classify, retrieve } from './knowledge.js';
import type { CostEstimate, DatabaseOption, TechStackOption } from '../models/types.js';

function quantity(raw: string) {
  const m = raw.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(million|thousand|k|m\b)?/i);
  return m ? Math.min(1e9, Math.round(+m[1] * (/^m/i.test(m[2] || '') ? 1e6 : m[2] ? 1000 : 1))) : undefined;
}

const number = '(?<![\\d,.])(\\d[\\d,.]{0,18}\\s*(?:million|thousand|k|m\\b)?)';
function last(text: string, pattern: string) {
  return quantity([...text.matchAll(new RegExp(pattern, 'gi'))].at(-1)?.[1] || '');
}

function freeTextConstraint(text: string) {
  return (
    /prefer|considering|thinking of|should (we|i) use/i.test(text) &&
    !/mandatory|required by|must use/i.test(text)
  );
}

// Only source-backed observations from a model may influence ranking.
export const signals = [
  'real-time',
  'bursty',
  'high traffic',
  'multi-region',
  'independent teams',
  'offline',
  'graph traversal',
  'variable schema',
  'semantic search',
] as const;
export type Observation = { signal: (typeof signals)[number]; quote: string };
export function discover(project: ProjectContext, conversation = '', observations: Observation[] = []) {
  const goal = project.ideaPrompt || project.description || conversation.split('\n')[0];
  const source = [
    project.domain,
    goal,
    project.description,
    project.targetUsers,
    project.tags?.join(' '),
    project.expectedScale,
    project.deploymentTarget,
    project.compliance?.join(' '),
    conversation,
  ]
    .filter(Boolean)
    .join('\n');
  const evidence = observations.filter((o) => o.quote.length >= 8 && source.includes(o.quote));
  const text = [source, ...evidence.map((o) => o.signal)].join('\n');
  const domain = classify(source, project.domain);
  const has = (re: RegExp) => re.test(text);
  const inDomain = (...names: string[]) => names.some((n) => domain.matches.includes(n));
  const users =
    last(
      text,
      number +
        '\\s*(?:(?:monthly|daily|active|registered|total)\\s+)*(?:users?|customers?|players?|mau|students?|devices?)\\b',
    ) ??
    (project.expectedScale && !/concurrent|rps/i.test(project.expectedScale)
      ? quantity(project.expectedScale)
      : undefined);
  const concurrent =
    last(text, number + '\\s*(?:concurrent|simultaneous|online at once)') ??
    last(text, 'concurrency[: ]+' + number);
  const traffic = last(text, number + '\\s*(?:rps|requests? per second|req/s)');
  const team =
    last(text, number + '\\s*(?:developers?|engineers?|devs?)') ??
    last(text, 'team of ' + number) ??
    (has(/\bsolo\b/i) ? 1 : undefined);
  const budget =
    last(text, '(?:\\$|USD\\s*)' + number) ??
    last(text, number + '\\s*USD\\b') ??
    (project.budget && !/[€£]|ZAR|^R\d/i.test(project.budget) ? quantity(project.budget) : undefined);
  const cheap = (budget ?? Infinity) < 100 || has(/\b(bootstrapped|low budget|free tier|zero budget)\b/i);
  const large =
    (users || 0) >= 100000 ||
    (concurrent || 0) >= 5000 ||
    (traffic || 0) >= 500 ||
    has(/\b(millions?|high traffic|massive)\b/i);
  const regulated =
    inDomain('Healthcare', 'Banking', 'FinTech', 'Government') ||
    has(/\b(hipaa|pci|soc ?2|gdpr|regulated)\b/i);
  const offline =
    has(/\b(offline|disconnected|local.only|embedded|air.gapped)\b/i) &&
    !has(/(?:no|without) offline|offline (?:is )?not/i);
  const local =
    has(/local.only|no server|standalone|embedded database/i) ||
    (offline && has(/single.user|embedded|desktop/i));
  const realtime =
    inDomain('Gaming', 'Telecommunications', 'IoT') ||
    has(/real.time|realtime|websockets?|streaming|live tracking/i);
  const burst = has(
    /\bburst(y|s)?\b|sporadic|intermittent|seasonal|serverless|lambda|functions as a service/i,
  );
  const privateHost = has(/on.prem|air.gapped|self.host/i);
  const distributed = has(/multi.region|active.active|global writes/i);
  const independent = has(/independent (?:teams|deployments|releases)|multiple teams|bounded contexts/i);
  const enterprise = regulated || has(/enterprise|sso|multi.tenant/i);
  const ai = inDomain('AI') || has(/semantic search/i);
  const lean = cheap || (team ?? Infinity) <= 3 || (project.timelineWeeks || 99) <= 6 || has(/\bmvp\b/i);
  const questions: string[] = [];
  if (concurrent && users && concurrent > users)
    questions.push(
      'Peak concurrency exceeds the stated user count. Are these sessions, devices or distinct people?',
    );
  if (local && large)
    questions.push('Is the scale estimate for separate installations or shared remote writes?');
  if (freeTextConstraint(text))
    questions.push('Which existing technology choices are mandatory and which may change?');
  const definedWorkflow=has(/\b(?:users?|staff|members?|employees?|teams?|customers?)\s+(?:(?:must|can|will|to|need to)\s+)?(?:create|submit|track|book|manage|review|record|upload|schedule|share|edit|approve|send|search|assign)\b/i);
  if (domain.name === 'General'&&!definedWorkflow)
    questions.push('Who performs the primary action and what business result defines success?');
  if (inDomain('Education', 'Recruitment') && has(/job|career|employer|placement/i)) {
    if (!has(/employers? (?:can |will )?(?:sign|register|create|have|do not)/i))
      questions.push('Do employers create accounts or does a coordinator post openings?');
    if (!has(/cvs?\b|resume/i)) questions.push('Will students upload CVs, and who may download them?');
  }
  if (offline && !local && !has(/sync|conflict/i))
    questions.push('Which edits must work offline and how should conflicting changes merge?');
  if (inDomain('Agriculture', 'Logistics') && !has(/offline|connectivity/i))
    questions.push('Must field staff continue working offline?');
  if (regulated && !has(/residency|jurisdiction|data region|stored in|hosted in|must stay in/i))
    questions.push('Which records are sensitive and where may they be stored?');
  if (!local && concurrent === undefined && traffic === undefined)
    questions.push('How many users will be active concurrently at peak, and how often will they write?');
  if (!users) questions.push('How many active users or devices do you expect at launch?');
  const criticalQuestions = questions.slice();
  if (!local && budget === undefined && !project.budget)
    questions.push('What monthly hosting budget should constrain the design?');
  if (!team) questions.push('How many engineers can maintain this and which platforms do they know?');
  if (!local && !project.deploymentTarget && !has(/cloud|on.prem|azure|aws|gcp|local.only/i))
    questions.push('Are there hosting or region restrictions?');
  const compliance = [
    ...new Set([
      ...(project.compliance || []),
      ...['GDPR', 'HIPAA', 'SOC 2', 'PCI-DSS', 'FERPA'].filter((k) =>
        has(new RegExp(k.replace(' ', '\\s*').replace('-DSS', '(?:[ -]?DSS)?'), 'i')),
      ),
    ]),
  ];
  const workflows: [RegExp, string, string][] = [
    [
      /uploads?|attachments?|resumes?|\bcvs?\b/i,
      'Accept files only from authorized contributors',
      'Quarantine unverified uploads and reject expired download grants',
    ],
    [
      /notifications?|reminders?|alerts?/i,
      'Deliver opted-in notifications',
      'Replay a delivery after timeout and verify the recipient receives one message',
    ],
    [
      /search|filters?|discovery/i,
      'Search visible records',
      'Remove permission and confirm the record disappears from search results',
    ],
    [
      /approv|moderation|review queue/i,
      'Separate submission and approval',
      'Reject self-approval and preserve the prior version',
    ],
    [
      /payments?|checkout|invoic/i,
      'Reconcile the payment lifecycle',
      'Replay a provider callback and verify a single state transition',
    ],
    [
      /reports?|analytics|dashboard/i,
      'Publish reconciled reporting totals',
      'Compare the report to source records at the same cutoff time',
    ],
    [
      /multi.tenant/i,
      'Isolate tenant data',
      'Attempt a cross-tenant read with a valid account and verify denial',
    ],
    [
      /booking|rsvp|reservations?/i,
      'Reserve a limited slot',
      'Race two requests for the final place and confirm one succeeds',
    ],
    [
      /chat|messaging/i,
      'Deliver messages to conversation members',
      'Remove a participant and verify new messages are no longer accessible',
    ],
  ];
  const capabilities = workflows.filter(([re]) => has(re)).map(([, title, test]) => ({ title, test }));
  const assumptions = [
    ...evidence.map((o) => 'Inferred ' + o.signal + ' from: ' + o.quote),
    users ? users + ' users or devices' : Math.max(1000, concurrent || 0) + ' active users for sizing only',
    concurrent !== undefined ? concurrent + ' concurrent' : '5% concurrent for sizing',
    traffic !== undefined ? traffic + ' requests/s' : 'one request per active connection every five seconds',
    project.budget || (budget !== undefined ? '$' + budget + '/month' : 'budget unknown'),
    team ? team + ' engineers' : 'team capacity unknown',
    project.deploymentTarget ||
      text.match(/\b(azure|aws|gcp)\b/i)?.[0] ||
      (privateHost ? 'private hosting' : 'hosting unconfirmed'),
  ];
  if (!project.timelineWeeks && !has(/\d+ (weeks?|months?)|deadline/i))
    questions.push('When must the first release ship?');
  const knowledge = retrieve(
    [
      text,
      domain.workflow,
      domain.name,
      'architecture api',
      large ? 'performance' : '',
      regulated ? 'security' : '',
    ].join(' '),
  );
  return {
    goal,
    capabilities,
    text,
    domain,
    users,
    concurrent,
    traffic,
    team,
    budget,
    cheap,
    large,
    regulated,
    offline,
    local,
    realtime,
    burst,
    privateHost,
    distributed,
    independent,
    enterprise,
    ai,
    lean,
    questions,
    criticalQuestions,
    definedWorkflow,
    compliance,
    assumptions,
    knowledge,
    has,
    inDomain,
    confidence: Math.max(25, 95 - questions.length * 8 - (domain.name === 'General' ? 12 : 0)),
  };
}

type Facts = ReturnType<typeof discover>;
type Rule = [boolean, number, string];
function rank(base: number, rules: Rule[]) {
  const active = rules.filter(([match]) => match);
  return {
    score: base + active.reduce((sum, [, weight]) => sum + weight, 0),
    reasons: active.map(([, weight, why]) => why + ' (' + (weight > 0 ? '+' : '') + weight + ')'),
  };
}
const descending = (a: { score: number }, b: { score: number }) => b.score - a.score;
const fit = (score: number) => Math.max(1, Math.min(99, score));

export function architectures(f: Facts) {
  const choices = [
    {
      name: 'Modular monolith',
      good: 'One release and local transactions',
      bad: 'Coupled releases and coarse scaling',
      scale: 'Replicate stateless processes, then isolate hot modules',
      ops: 'Low',
      base: 18,
      ...rank(60, [
        [f.lean, 16, 'limited delivery capacity'],
        [f.regulated, 6, 'single audit boundary'],
        [f.privateHost, 10, 'private deployment'],
      ]),
    },
    {
      name: 'Microservices',
      good: 'Independent releases and fault isolation',
      bad: 'Distributed consistency, tracing and on-call overhead',
      scale: 'Scale each bounded context independently',
      ops: 'High',
      base: 125,
      ...rank(31, [
        [f.large, 16, 'high load'],
        [f.independent, 35, 'separate release owners'],
        [(f.team || 0) >= 12, 18, 'staffed service ownership'],
        [f.lean, -32, 'small operating budget or team'],
      ]),
    },
    {
      name: 'Serverless',
      good: 'Low idle compute and automatic bursts',
      bad: 'Cold starts, vendor coupling and concurrency quotas',
      scale: 'Cap parallelism and buffer bursts',
      ops: 'Medium',
      base: 3,
      ...rank(45, [
        [f.burst, 38, 'bursty demand'],
        [f.cheap, 12, 'idle savings'],
        [f.realtime, -25, 'persistent connections'],
        [f.privateHost || f.local, -80, 'hosting restriction'],
      ]),
    },
    {
      name: 'Event-driven ingestion',
      good: 'Backpressure and replay for asynchronous writes',
      bad: 'Ordering, lag and poison messages',
      scale: 'Partition by source and watch consumer lag',
      ops: 'High',
      base: 58,
      ...rank(33, [
        [f.inDomain('IoT', 'Telecommunications', 'Manufacturing'), 45, 'device event stream'],
        [f.large, 9, 'peak absorption'],
        [f.lean, -12, 'operating effort'],
      ]),
    },
    {
      name: 'Local-first application',
      good: 'Immediate writes during disconnection',
      bad: 'Conflict handling and device recovery',
      scale: 'Sync deltas per client when connected',
      ops: 'Medium',
      base: f.local ? 0 : 15,
      ...rank(15, [
        [f.offline || f.local, 70, 'disconnected use'],
        [f.local, 20, 'single device'],
      ]),
    },
  ];
  return choices.sort(descending).map((c) => ({ ...c, why: c.reasons.join(', ') || c.good }));
}

export function technologies(f: Facts) {
  const options: TechStackOption[] = [];
  function add(
    name: string,
    layer: 'Frontend' | 'Backend',
    base: number,
    pros: string,
    cons: string,
    metrics: number[],
    ...rules: Rule[]
  ) {
    const { score, reasons } = rank(base, rules);
    const [developerVelocity, scalability, ecosystem, learningCurve, maintenanceCost] = metrics;
    options.push({
      name,
      layer,
      fitScore: fit(score),
      developerVelocity,
      scalability,
      ecosystem,
      learningCurve,
      maintenanceCost,
      pros: [pros],
      cons: [cons],
      recommended: false,
      justification: [pros, ...reasons].join('. '),
    });
  }
  const { has, inDomain } = f;
  const mobile = has(/\b(mobile|android|ios|native app)\b/i);
  add(
    'Vue',
    'Frontend',
    63,
    'Compact form workflows',
    'Smaller hiring pool in some markets',
    [90, 80, 80, 25, 30],
    [f.lean, 14, 'short ramp'],
    [has(/\bvue\b/i), 24, 'Vue preference'],
  );
  add(
    'Next.js',
    'Frontend',
    50,
    'Server rendering for public discovery',
    'Server runtime and cache invalidation',
    [80, 85, 95, 55, 55],
    [
      inDomain('Tourism', 'Real Estate', 'E-commerce', 'Recruitment') || has(/\bseo\b/i),
      35,
      'searchable catalog',
    ],
    [has(/next\.js/i), 22, 'requested framework'],
  );
  add(
    'Angular',
    'Frontend',
    47,
    'Consistent forms and conventions',
    'Higher setup effort',
    [65, 90, 85, 70, 55],
    [f.enterprise, 28, 'governed workflows'],
    [has(/angular/i), 30, 'existing skills'],
  );
  add(
    'Flutter',
    'Frontend',
    35,
    'Device storage and cross-platform UI',
    'Web accessibility requires extra testing',
    [80, 75, 78, 55, 45],
    [mobile || f.offline, 55, 'device workflow'],
  );
  add(
    'React',
    'Frontend',
    55,
    'Interactive component ecosystem',
    'State management decisions',
    [83, 88, 96, 50, 50],
    [f.realtime, 22, 'live updates'],
    [has(/\breact\b/i), 30, 'React preference'],
  );
  add(
    'Django',
    'Backend',
    62,
    'Built-in administration and data validation',
    'CPU-heavy jobs need isolated workers',
    [92, 76, 90, 40, 35],
    [f.ai || has(/python|django/i), 27, 'Python ecosystem'],
    [f.lean, 10, 'rapid delivery'],
  );
  add(
    'Go',
    'Backend',
    48,
    'Efficient concurrent services',
    'More manual business tooling',
    [65, 96, 82, 45, 35],
    [f.large || f.realtime, 31, 'concurrency'],
    [has(/\b(go|golang)\b/i), 20, 'Go preference'],
  );
  add(
    'ASP.NET Core',
    'Backend',
    45,
    'Policy authorization and identity integration',
    'Requires .NET expertise',
    [75, 91, 89, 55, 45],
    [has(/azure|microsoft|\.net|c#/i), 43, 'Microsoft environment'],
    [f.enterprise, 10, 'identity controls'],
  );
  add(
    'Spring Boot',
    'Backend',
    44,
    'Transaction boundaries and integration adapters',
    'Memory and startup overhead',
    [68, 90, 93, 69, 60],
    [f.regulated, 32, 'transaction governance'],
    [has(/\bjava\b|spring/i), 32, 'JVM experience'],
  );
  add(
    'Node.js with Fastify',
    'Backend',
    54,
    'Low-overhead asynchronous handlers',
    'CPU work blocks event loop',
    [88, 83, 92, 38, 42],
    [f.burst, 23, 'short-lived handlers'],
    [has(/typescript|node\.?js|javascript/i), 32, 'shared language'],
  );
  options.sort((a, b) => b.fitScore - a.fitScore);
  const winners = (['Frontend', 'Backend'] as const).map((layer) => options.find((o) => o.layer === layer)!);
  winners.forEach((o) => (o.recommended = true));
  if (f.local) {
    for (const option of options) if (option.layer === 'Backend') option.recommended = false;
    return {
      options,
      recommendedFrontend: winners[0].name,
      recommendedBackend: 'In-process domain module',
      whyItWins:
        'Device-only use needs local persistence and recovery. ' +
        winners[0].justification +
        '. A separate hosted API would add a network dependency.',
    };
  }
  return {
    options,
    recommendedFrontend: winners[0].name,
    recommendedBackend: winners[1].name,
    whyItWins: winners.map((o) => o.name + ': ' + o.justification + '. Trade-off: ' + o.cons[0]).join('. '),
  };
}

export function databases(f: Facts) {
  const { has, inDomain } = f;
  const graph = has(/multi.hop|graph traversal|friend.of.friend|knowledge graph/i);
  const events = inDomain('IoT', 'Telecommunications');
  const relational = f.regulated || inDomain('Tourism', 'E-commerce', 'Education');
  const options: DatabaseOption[] = [];
  function add(
    name: string,
    type: DatabaseOption['type'],
    base: number,
    consistency: string,
    queries: string,
    scaling: string,
    cost: string,
    complexity: DatabaseOption['complexity'],
    limit: string,
    ...rules: Rule[]
  ) {
    const { score, reasons } = rank(base, rules);
    options.push({
      name,
      type,
      fitScore: fit(score),
      recommended: false,
      scaling,
      cost,
      complexity,
      pros: [consistency, queries],
      cons: [limit],
      justification: [
        ...reasons,
        consistency,
        queries,
        'Maintenance and learning effort: ' + complexity,
        limit,
      ].join('. '),
    });
  }
  add(
    'PostgreSQL',
    'Relational',
    61,
    'ACID transactions',
    'Foreign keys, B-tree ranges, joins and window analytics',
    'Primary with standby failover and read replicas',
    'Instance plus storage',
    'Medium',
    'Write scaling needs partition design',
    [relational, 15, 'cross-record invariants'],
    [has(/geospatial|gis\b/i), 20, 'spatial indexing'],
  );
  add(
    'MySQL',
    'Relational',
    57,
    'Transactional InnoDB',
    'Indexed joins and key lookups, offload heavy reporting',
    'Read replicas and managed failover',
    'Low entry hosting',
    'Low',
    'Replica reads can lag',
    [has(/mysql|php|lamp/i), 30, 'existing ecosystem'],
    [inDomain('E-commerce', 'Tourism'), 22, 'catalog lookups'],
  );
  add(
    'SQL Server',
    'Relational',
    42,
    'ACID transactions',
    'Foreign keys, clustered indexes and columnstore reporting',
    'Availability groups and readable secondaries',
    'Edition and license dependent',
    'High',
    'Licensing and platform administration',
    [has(/sql server|azure|microsoft|\.net/i), 43, 'Microsoft integration'],
  );
  add(
    'MongoDB',
    'Document',
    46,
    'Atomic document writes with configurable read concerns',
    'Embed related fields, compound indexes and aggregation pipelines',
    'Replica sets and sharding with elections',
    'Replica capacity and storage',
    'Medium',
    'Cross-document invariants require extra coordination',
    [has(/document store|variable schema|flexible schema|nested documents/i), 40, 'variable aggregates'],
    [inDomain('Real Estate'), 22, 'heterogeneous listings'],
  );
  add(
    'Neo4j',
    'Graph',
    31,
    'ACID graph updates',
    'Index starting nodes, traverse edges and analyze paths',
    'Cluster replicas with leader elections',
    'Graph size and memory',
    'High',
    'Simple tabular reports gain little',
    [graph, 55, 'multi-hop traversal'],
    [inDomain('Social'), 15, 'relationship queries'],
  );
  add(
    'Redis',
    'Key-value',
    15,
    'Atomic commands, asynchronous replication',
    'Direct keys and sorted sets for rankings, limited joins or analytics',
    'Cluster slots and replica promotion',
    'Memory bound',
    'Medium',
    'Use as derived state when acknowledged writes cannot be lost',
    [f.realtime, 18, 'hot reads'],
    [inDomain('Gaming'), 20, 'leaderboards'],
  );
  add(
    'Cassandra',
    'Wide-column',
    28,
    'Tunable quorum consistency',
    'Partition keys and clustering order, denormalize relationships and export analytics',
    'Replicated partitions tolerate node loss at suitable quorum',
    'Multi-node baseline',
    'High',
    'Hot partitions and repair overhead',
    [events, 30, 'time-bucketed ingestion'],
    [events && f.large, 34, 'sustained write volume'],
  );
  add(
    'CockroachDB',
    'Relational',
    39,
    'Serializable distributed transactions',
    'SQL joins and secondary indexes, isolate analytical scans',
    'Range replication with quorum failover',
    'Multiple replicas and inter-region traffic',
    'High',
    'Cross-region commit latency',
    [f.distributed, 51, 'regional write continuity'],
  );
  add(
    'Firebase Firestore',
    'BaaS',
    44,
    'Consistent server reads, offline clients may be stale',
    'Composite indexes and document references, export analytics',
    'Managed replicas with regional availability options',
    'Per operation and egress',
    'Low',
    'Read fan-out and client conflict policy',
    [f.offline && !f.local, 42, 'offline synchronization'],
    [f.privateHost, -85, 'managed-only service'],
  );
  add(
    'Supabase',
    'BaaS',
    49,
    'Transactional relational core',
    'Indexed joins, row policies and SQL analytics',
    'Primary with plan-dependent replicas and recovery',
    'Compute tier plus usage',
    'Low',
    'Validate policy coverage and connection limits',
    [f.lean && !f.regulated, 26, 'small operations team'],
    [f.privateHost, -20, 'self-hosting overhead'],
  );
  add(
    'SQLite',
    'Embedded',
    33,
    'Serialized ACID writes',
    'Local joins and B-tree indexes, lightweight reporting',
    'Single file without native automatic failover',
    'No server fee',
    'Low',
    'Single writer and file recovery constrain shared workloads',
    [f.local, 63, 'standalone device'],
    [f.large || inDomain('Social'), -26, 'concurrent writers'],
  );
  add(
    'Vector database',
    'Vector',
    19,
    'Index visibility depends on engine',
    'Approximate similarity indexes, metadata filters, no general joins or BI',
    'Replicate shards and rebuild indexes from originals',
    'Memory and embedding volume',
    'High',
    'Keep canonical entities elsewhere and test recall',
    [f.ai, 27, 'semantic search'],
    [has(/vector search|nearest neighbor/i), 12, 'similarity queries'],
  );
  options.sort((a, b) => b.fitScore - a.fitScore);
  const best = options[0];
  best.recommended = true;
  return {
    options,
    recommended: best.name,
    whyItWins:
      best.justification +
      '. ' +
      best.scaling +
      '. Compared with ' +
      options[1].name +
      ': ' +
      options[1].cons[0] +
      '.',
  };
}

export function estimate(
  f: Facts,
  architecture: ReturnType<typeof architectures>[number],
  db: string,
  users = f.users || Math.max(1000, f.concurrent || 0),
): CostEstimate {
  const ratio = users / (f.users || Math.max(1000, f.concurrent || 0));
  const rps = (f.traffic ?? (f.concurrent ?? (f.users || 1000) * 0.05) / 5) * ratio;
  const units = Math.max(1, Math.ceil(rps / 100));
  const gb = users * (f.realtime ? 1 : 0.2);
  const cluster = ['Cassandra', 'CockroachDB', 'Neo4j', 'SQL Server'].includes(db);
  const event = architecture.name === 'Event-driven ingestion';
  const items: [string, number, string][] = [
    [
      'Hosting',
      architecture.base * units,
      '$' + architecture.base + ' per 100 peak requests/s capacity block',
    ],
    [
      'Database',
      db === 'SQLite' ? 0 : (cluster ? 120 : 20) * Math.ceil(units / 3) * (f.regulated ? 2 : 1),
      '$' + (cluster ? 120 : 20) + ' per three blocks, double for sensitive standby',
    ],
    ['Storage', users * 0.05 * 0.025, '50 MB/user at $0.025/GB'],
    ['Bandwidth', gb * 0.08, gb.toFixed(1) + ' GB at $0.08/GB'],
    [
      'AI inference',
      f.ai ? users * 10 * 0.002 : 0,
      '10 calls/user at $0.002 per call if model inference is needed',
    ],
    ['Monitoring', 5 + units * 2, '$5 base plus $2 per block'],
    ['Email', users * 3 * 0.0002, '3 messages/user at $0.20 per thousand'],
    ['Queues', event || f.burst ? units * 4 : 0, '$4 per ingestion or burst block'],
    ['Caching', units >= 5 ? units * 3 : 0, '$3 per block after four blocks if hit rates justify caching'],
    ['CDN', gb * 0.02, '$0.02/GB edge delivery in addition to origin bandwidth'],
  ];
  const breakdown = items.map(([category, amount, notes]) => {
    const monthly = f.local ? 0 : Math.round(amount);
    return {
      category,
      monthly,
      annual: monthly * 12,
      notes: f.local ? 'Standalone device, no hosted service' : notes,
    };
  });
  const monthlyTotal = breakdown.reduce((sum, item) => sum + item.monthly, 0);
  return {
    currency: 'USD',
    tier: users >= 100000 ? 'Enterprise' : users >= 10000 ? 'Growth' : 'Startup',
    breakdown,
    monthlyTotal,
    annualTotal: monthlyTotal * 12,
    optimizationTips: [
      'Illustrative USD rates rounded per category. Excludes staff, taxes and support. Validate regional pricing and load.',
      'Measure ' + [...breakdown].sort((a, b) => b.monthly - a.monthly)[0].category + ' usage first.',
    ],
  };
}

export function assess(project: ProjectContext, conversation = '', observations: Observation[] = []) {
  const f = discover(project, conversation, observations);
  const choices = architectures(f);
  const architecture = choices[0];
  const tech = technologies(f);
  const database = databases(f);
  const costs = estimate(f, architecture, database.recommended);
  const risks = [f.domain.risk, architecture.bad, database.options[0].cons[0]];
  if (f.has(/\bsqlite\b/i) && database.recommended !== 'SQLite')
    risks.unshift(
      'SQLite serializes writes. For a shared feed or concurrent updates, test lock waits before launch. Prefer ' +
        database.recommended +
        ' for shared state and keep SQLite for local drafts.',
    );
  if (f.has(/\bredis\b/i) && f.has(/primary|only database|source of truth/i))
    risks.unshift(
      'Redis as the only source of truth needs an explicit loss tolerance and failover test. Keep recoverable records in ' +
        database.recommended +
        '.',
    );
  if (f.has(/serverless|lambda/i) && f.privateHost)
    risks.unshift(
      'A hosted function platform conflicts with private hosting. Confirm the allowed execution environment.',
    );
  if (f.has(/microservices/i) && f.lean)
    risks.unshift(
      'Splitting services before staffing on-call ownership adds coordination cost. Prove the need with deployment metrics.',
    );
  if (f.budget !== undefined && costs.monthlyTotal > f.budget)
    risks.unshift(
      'The estimated $' +
        costs.monthlyTotal +
        '/month exceeds $' +
        f.budget +
        '. Reduce scope or revise the budget before launch.',
    );
  const stages = [
    'Prove the critical transaction and test restore',
    'Measure slow queries and index the hot path',
    'Bound connection pools and move slow integrations off the request path',
    'Load-test hot partitions and isolate read traffic',
    'Exercise regional failure and shard only measured bottlenecks',
  ];
  const scale = [100, 1000, 10000, 100000, 1000000].map(
    (n, i) =>
      n.toLocaleString('en-US') +
      ' users: ' +
      (f.local
        ? 'Standalone installs. Reassess sync and hosting before sharing data'
        : stages[i] + '. Watch ' + f.domain.entity + ' contention') +
      ' (~$' +
      estimate(f, architecture, database.recommended, n).monthlyTotal +
      '/mo)',
  );
  return { f, architecture, choices, tech, database, costs, risks, scale };
}
export type Assessment = ReturnType<typeof assess>;
