import type { GeneratedBlueprintBundle as Bundle } from './types.js';
import type { Assessment } from './assessment.js';

export function inspectArchitecture(a: Assessment, b: Bundle, sql: string, contract: string) {
  const {
    securityJson: security,
    performanceJson: performance,
    costsJson: costs,
    reviewJson: review,
  } = b.analysis;
  const findings: typeof review.weaknesses = [];
  const flag = (area: string, severity: 'High' | 'Medium' | 'Low', detail: string, suggestion: string) => {
    findings.push({ area, severity, detail, suggestion });
  };
  const { f } = a;
  const topology = b.diagrams.find((d) => d.diagramType === 'deployment')?.mermaidCode || '';
  if (!/replica|standby|failover/i.test(topology))
    flag(
      'Single point of failure',
      f.local ? 'Medium' : 'High',
      'No independent recovery node is shown for ' + b.analysis.databaseJson.recommended,
      f.local
        ? 'Test encrypted device backup and restore.'
        : 'Define failover ownership, replica placement and a recovery drill.',
    );
  const unverified = security.owaspTop10.filter((x) => x.status !== 'Covered');
  if (unverified.length || !security.encryption || !security.authentication)
    flag(
      'Security',
      'High',
      unverified.length + ' security controls await verification. ' + f.domain.risk,
      'Require evidence for access denial, credential rotation and encrypted restores before release.',
    );
  const indexes = ['recent_by_owner', 'history_by_record', 'history_by_actor'].filter(
    (name) => !sql.includes('INDEX ' + name + ' '),
  );
  if (indexes.length || !performance.indexes.length)
    flag(
      'Index strategy',
      'High',
      'Missing access paths: ' + (indexes.join(', ') || 'primary listing'),
      'Restore owner, actor and record indexes and inspect query plans.',
    );
  const roles = b.requirements.roles;
  if (
    !roles.length ||
    roles.some((r) => !r.permissions.length || r.permissions.includes('*')) ||
    !security.authorization
  )
    flag(
      'RBAC',
      'High',
      'Undefined or unrestricted role policy',
      'Define resource-scoped grants and deny unmatched requests.',
    );
  else if (!roles.some((r) => r.permissions.includes('review own denied')))
    flag(
      'RBAC',
      'Medium',
      'Assigned-review permission alone does not prevent self-approval.',
      'Enforce reviewer ID different from owner ID and test privilege changes.',
    );
  if (!contract.includes('"security"') || !contract.includes('401'))
    flag(
      'API security',
      'High',
      'Protected paths or authentication failures are unspecified.',
      'Require authentication on every resource path.',
    );
  if (f.large || f.realtime || !f.concurrent)
    flag(
      'Scaling',
      f.large ? 'High' : 'Medium',
      b.analysis.databaseJson.options[0].cons[0] + ' Peak capacity is unproven.',
      a.architecture.scale,
    );
  if (performance.targetThroughputRps > 0)
    flag(
      'Performance',
      'Medium',
      'The ' + performance.estimatedLatencyP95Ms + ' ms p95 target is an estimate.',
      'Replay ' +
        performance.targetThroughputRps +
        ' requests/s including ' +
        f.domain.integration +
        ' timeouts. Measure tail latency.',
    );
  if (!performance.queues.length)
    flag(
      'Coupling',
      'Medium',
      'Synchronous dependency on ' + f.domain.integration + ' may block writes.',
      'Isolate with an adapter and timeout. Use durable delivery when outages cannot block intake.',
    );
  if (f.budget === undefined || costs.monthlyTotal > f.budget)
    flag(
      'Cost',
      f.budget === undefined ? 'Medium' : 'High',
      'Estimated $' +
        costs.monthlyTotal +
        '/mo ' +
        (f.budget === undefined ? 'has no confirmed USD ceiling.' : 'exceeds $' + f.budget + '.'),
      'Check regional rates and reduce the highest-cost component before committing.',
    );
  if (b.requirements.nonFunctionalRequirements.some((r) => r.category === 'Recovery' && !/\d/.test(r.target)))
    flag(
      'Availability',
      'High',
      'Recovery time and data loss limits are unconfirmed.',
      'Agree RTO and RPO with the service owner and time a full restore.',
    );
  if (f.regulated || f.compliance.length)
    flag(
      'Compliance',
      'High',
      'Scope and retention evidence pending for ' + (f.compliance.join(', ') || f.domain.name) + '.',
      'Map sensitive fields, owners and regions. Obtain an applicability review.',
    );
  review.weaknesses = findings;
  review.summary +=
    ' Design review identified ' +
    findings.length +
    ' open findings. Severity reflects potential impact, not a verified incident.';
  return findings;
}
