// Domain defaults are hypotheses. A match never establishes legal applicability.
const domains: [string, RegExp, string, string, string, string, string][] = [
  [
    'Banking',
    /\b(bank(s|ing)?|core banking)\b/i,
    'Transfer',
    'Account holder',
    'Balance debits and credits atomically',
    'settlement rails',
    'Reconcile duplicate settlements and confirm retention rules',
  ],
  [
    'FinTech',
    /\b(fintech|ledger|invoice\w*|payments?|wallets?|billing)\b/i,
    'Payment',
    'Merchant',
    'Reconcile idempotent payment events',
    'payment gateway',
    'Keep card data outside the ledger and confirm dispute handling',
  ],
  [
    'Healthcare',
    /\b(health\w*|clinic\w*|patients?|hospital\w*|medical|hipaa)\b/i,
    'Encounter',
    'Clinician',
    'Limit record access to the care relationship',
    'EHR via FHIR',
    'Record consent changes and audit emergency access',
  ],
  [
    'Education',
    /\b(education\w*|students?|university|campus\w*|courses?|schools?|lms)\b/i,
    'Enrollment',
    'Student',
    'Enforce enrollment capacity during registration spikes',
    'student information system',
    'Scope staff access by cohort and verify student privacy rules',
  ],
  [
    'Agriculture',
    /\b(agri\w*|farm\w*|crops?|irrigation)\b/i,
    'Observation',
    'Grower',
    'Preserve field observations across connectivity gaps',
    'weather feed',
    'Restrict access to precise farm locations',
  ],
  [
    'E-commerce',
    /\b(e-?commerce|checkout|shopping|marketplace|storefront|retail|inventory)\b/i,
    'Order',
    'Shopper',
    'Reserve stock before capture and expire abandoned holds',
    'fulfillment provider',
    'Verify signed callbacks and refund authority',
  ],
  [
    'Government',
    /\b(government|municipal\w*|public sector|citizens?)\b/i,
    'Application',
    'Resident',
    'Track case decisions and appeals',
    'identity registry',
    'Confirm residency, accessibility and public records policy',
  ],
  [
    'Manufacturing',
    /\b(manufactur\w*|factory|assembly line|industrial)\b/i,
    'WorkOrder',
    'Operator',
    'Trace batches through machine downtime',
    'MES gateway',
    'Isolate plant controls from reporting traffic',
  ],
  [
    'Telecommunications',
    /\b(telecom\w*|cdr|telco|5g)\b/i,
    'UsageEvent',
    'Subscriber',
    'Deduplicate high-volume usage events before rating',
    'billing mediation',
    'Minimize retained subscriber identifiers',
  ],
  [
    'IoT',
    /\b(iot|sensors?|mqtt|telemetry|devices?)\b/i,
    'Reading',
    'Device owner',
    'Reorder delayed telemetry by device sequence',
    'MQTT broker',
    'Rotate per-device credentials and quarantine revoked devices',
  ],
  [
    'AI',
    /\b(ai|llms?|rag|embeddings?|inference|machine learning|vector search)\b/i,
    'Inference',
    'Analyst',
    'Evaluate grounded outputs against labeled examples',
    'model endpoint',
    'Filter retrieval by tenant before inference and redact prompts',
  ],
  [
    'Logistics',
    /\b(logistics|shipments?|dispatch|fleet|delivery tracking)\b/i,
    'Shipment',
    'Dispatcher',
    'Reject stale position updates during route changes',
    'carrier tracking API',
    'Expire driver location history',
  ],
  [
    'Tourism',
    /\b(tourism|hotels?|travel|bookings?|reservations?)\b/i,
    'Booking',
    'Traveler',
    'Prevent double booking under concurrent requests',
    'availability channel manager',
    'Limit passport retention and audit cancellations',
  ],
  [
    'Real Estate',
    /\b(real estate|property|listings?|rental)\b/i,
    'Listing',
    'Agent',
    'Search active listings by location and price',
    'mapping service',
    'Validate publication authority and protect addresses',
  ],
  [
    'Gaming',
    /\b(gaming|games?|multiplayer|matchmaking)\b/i,
    'Match',
    'Player',
    'Validate state transitions on the authoritative server',
    'matchmaking service',
    'Detect replayed commands and assess child privacy',
  ],
  [
    'Social',
    /\b(social|social network|social media|followers?|friend graph)\b/i,
    'Post',
    'Member',
    'Filter feeds by follow and block relationships',
    'moderation queue',
    'Propagate blocks to cached feeds',
  ],
  [
    'Developer Tools',
    /\b(developer tools|code review|ci pipeline|source control)\b/i,
    'Build',
    'Developer',
    'Reproduce builds from immutable source revisions',
    'source control webhook',
    'Isolate untrusted builds from signing credentials',
  ],
  [
    'Recruitment',
    /\b(job portal|job board|job search|job placement|job applications?|employers?|recruit\w*|cvs?|resumes?)\b/i,
    'Application',
    'Candidate',
    'Track applications through hiring decisions',
    'applicant tracking system',
    'Restrict resume visibility and set deletion deadlines',
  ],
];
export function classify(text: string, declared = '') {
  const matches = domains.filter(([, re]) => re.test(text));
  matches.sort(
    ([, a], [, b]) => Number(b.test(declared)) - Number(a.test(declared)) || text.search(a) - text.search(b),
  );
  // Distinguish the audience from the transaction being designed.
  const hiring = matches.find(([name]) => name === 'Recruitment');
  if (
    hiring &&
    matches.some(([name]) => name === 'Education') &&
    !/enroll|registration capacity/i.test(text)
  ) {
    return {
      name: 'Student recruitment',
      entity: hiring[2],
      actor: 'Student',
      workflow: hiring[4],
      integration: hiring[5],
      risk: hiring[6],
      matches: matches.map((d) => d[0]),
      related: ['Verify employer access to applications before sharing student records'],
    };
  }
  const [name, , entity, actor, workflow, integration, risk] = matches[0] ?? [
    'General',
    null,
    'Record',
    'Contributor',
    'Validate the primary transaction and its failure path',
    'downstream system',
    'Identify sensitive fields and their owners',
  ];
  return {
    name,
    entity,
    actor,
    workflow,
    integration,
    risk,
    matches: matches.map((d) => d[0]),
    related: matches.slice(1).map((d) => d[4] + '. ' + d[6]),
  };
}

const library = [
  [
    'boundaries',
    'monolith modular team mvp maintenance architecture',
    'Keep writes behind module ports. Split only after measuring coordination or scaling pressure.',
  ],
  [
    'events',
    'microservices distributed events payments orders retries queues',
    'Commit an outbox entry with each state change. Deduplicate consumers by event ID before side effects.',
  ],
  [
    'functions',
    'cloud serverless lambda burst sporadic',
    'Bound worker concurrency to database capacity and test a cold start against the latency budget.',
  ],
  [
    'storage',
    'database relationships sql sqlite transactions consistency',
    'Exercise concurrent writers and restore a backup before accepting a storage design.',
  ],
  [
    'access',
    'security healthcare banking personal authentication authorization permissions',
    'Authorize every resource against its owner and test cross-tenant denial with valid identities.',
  ],
  [
    'latency',
    'performance scaling concurrency traffic realtime gaming',
    'Measure queue wait and database time separately at p95 before adding a cache.',
  ],
  [
    'contracts',
    'api integration webhooks http',
    'Document retry semantics and use contract tests for incompatible schema changes.',
  ],
  [
    'delivery',
    'testing deployment roadmap release sprint',
    'Expand schemas before switching readers. Delay destructive changes until the rollback window closes.',
  ],
  [
    'edge',
    'offline sync agriculture connectivity mobile',
    'Persist an operation log locally. Resolve concurrent edits per field and surface unresolved conflicts.',
  ],
  [
    'telemetry',
    'iot mqtt sensors manufacturing telecommunications telemetry',
    'Partition by device and time bucket. Compact old readings into rollups after validating late arrivals.',
  ],
  [
    'retrieval',
    'ai llm vector embeddings search',
    'Compare retrieval recall against a labeled corpus and remove deleted documents from indexes.',
  ],
  [
    'feeds',
    'social network graph feeds followers',
    'Fan out ordinary posts on write but fetch celebrity posts on read to bound write amplification.',
  ],
  [
    'capacity',
    'education enrollment inventory booking tourism overselling',
    'Use conditional reservations with expiry and reconcile stale holds before reopening capacity.',
  ],
] as const;

export function retrieve(text: string) {
  const terms = new Set(text.toLowerCase().match(/[a-z0-9]+/g));
  return library
    .map(([id, tags, guidance]) => ({
      id,
      guidance,
      relevance: tags.split(' ').filter((t) => terms.has(t)).length,
    }))
    .filter((x) => x.relevance)
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, 4);
}
