import type { Assessment } from './assessment.js';
import { assess, estimate } from './assessment.js';
import type { ChatGenerationInput } from './types.js';
import type { ReasoningStep, SecurityAudit } from '../models/types.js';

export const list = (items: string[]) => items.map((s) => '- ' + s).join('\n');
export function security({ f }: Assessment): SecurityAudit {
  const controls = [
    ['Broken access control', 'Test owner, role and tenant checks on every object operation'],
    ['Misconfiguration', 'Review production defaults, allowed origins and public storage'],
    ['Supply chain failures', 'Pin dependencies, verify provenance and block vulnerable releases'],
    ['Cryptographic failures', 'Use TLS in transit and managed encryption at rest'],
    ['Injection', 'Validate requests and parameterize data access'],
    ['Insecure design', f.domain.risk],
    ['Authentication failures', 'Require 2FA for privileged users and throttle recovery attempts'],
    ['Integrity failures', 'Verify signed artifacts and inbound event authenticity'],
    ['Logging and alerting', 'Audit privileged changes and alert on unexpected access'],
    ['Exceptional conditions', 'Fail closed on policy timeouts and test partial writes'],
  ];
  return {
    overallScore: 0,
    authentication: 'Use an identity provider with 2FA and tested recovery',
    authorization: 'Deny by default. Check ' + f.domain.entity + ' ownership and role on every action',
    rateLimiting: 'Limit by account and source. Bound requests to ' + f.domain.integration,
    encryption: 'TLS in transit, managed at-rest keys and encrypted backups',
    secrets: 'Rotate service credentials in a secret manager. Keep keys out of logs',
    sessions: 'Expire idle sessions and revoke on role changes',
    validation: 'Validate payload shape, size and ownership at entry',
    owaspTop10: controls.map(([risk, mitigation], i) => ({
      id: 'A' + String(i + 1).padStart(2, '0'),
      risk,
      mitigation,
      severity: i === 0 || f.regulated ? 'High' : 'Medium',
      status: 'Planned',
    })),
    recommendations: [
      'Score measures verified controls. No implementation evidence supplied.',
      'Threat: a compromised ' +
        f.domain.actor +
        ' account accesses another owner’s ' +
        f.domain.entity +
        '. Test denial and inspect redacted audit logs.',
      f.domain.risk,
      'Scope GDPR by processing context, SOC 2 by assurance commitments, PCI-DSS by card flows and HIPAA by covered relationships. Confirm applicability with a qualified reviewer.',
    ],
  };
}

export function describe(a: Assessment) {
  const { f, choices, architecture, tech, database, costs, risks } = a;
  const business = (f.domain.name === 'General' ? 'Unconfirmed domain' : f.domain.name) + ' — ' + f.goal;
  const comparison = choices.map(
    (c) =>
      c.name +
      ' (' +
      c.ops +
      ' operating effort, ~$' +
      estimate(f, c, database.recommended).monthlyTotal +
      '/mo): ' +
      c.good +
      '. ' +
      c.scale +
      '. Risk: ' +
      c.bad +
      '. Fit: ' +
      c.why +
      '.',
  );
  const decision =
    architecture.name +
    ' for the ' +
    f.domain.entity +
    ' workflow. Selection factors: ' +
    architecture.why +
    '. ' +
    choices[1].name +
    ' offers ' +
    choices[1].good.toLowerCase() +
    ' but introduces ' +
    choices[1].bad.toLowerCase() +
    '.';
  const confidence =
    f.confidence +
    '/100 evidence coverage, not a success probability. ' +
    f.questions.length +
    ' open questions. ' +
    (f.questions[0] || 'Validate the workload with a pilot.');
  const cost =
    '~$' + costs.monthlyTotal + '/month, $' + costs.annualTotal + '/year. ' + costs.optimizationTips[0];
  const stack = tech.recommendedFrontend + ' + ' + tech.recommendedBackend + ' + ' + database.recommended;
  const evidence = f.knowledge.map((k) => '[' + k.id + '] ' + k.guidance);
  const next = [
    'Prototype the ' + f.domain.entity + ' workflow with ' + f.domain.integration + '.',
    'Resolve this risk before rollout: ' + risks[0],
    architecture.scale,
  ];
  const rows: [string, string, string[]][] = [
    ['Business requirements', business, [f.domain.workflow, ...f.domain.related, ...f.questions]],
    ['Architecture alternatives', decision, comparison],
    [
      'Technology fit',
      tech.whyItWins,
      tech.options.map((o) => o.name + ' ' + o.fitScore + ': ' + o.justification),
    ],
    [
      'Data model',
      database.recommended + ' — ' + database.whyItWins,
      database.options.map((o) => o.name + ': ' + o.justification),
    ],
    ['Security scope', f.domain.risk, security(a).recommendations],
    ['Capacity', architecture.scale, a.scale],
    ['Operating cost', cost, costs.breakdown.map((c) => c.category + ' $' + c.monthly + ': ' + c.notes)],
    ['Risks', risks[0], risks.slice(1)],
    ['Engineering guidance', evidence[0] || f.domain.workflow, evidence.slice(1)],
    ['Proposed decision', stack, next],
    ['Confidence', confidence, f.assumptions],
  ];
  const trace: ReasoningStep[] = rows.map(([name, summary, details], i) => ({
    step: i + 1,
    name,
    summary,
    details,
    status: i === 7 || i === 4 || (i === 10 && f.questions.length) ? 'warning' : 'complete',
    ...(i === 10 ? { score: f.confidence } : {}),
  }));
  return { business, comparison, decision, confidence, cost, stack, evidence, next, trace };
}

export function consultation(input: ChatGenerationInput) {
  const history = input.messages.filter((m) => m.role === 'user').map((m) => m.content);
  const query = history.at(-1) || '';
  const project = input.projectContext || {
    name: 'Project',
    description: '',
    domain: '',
    ideaPrompt: history.find((s) => !/^\s*(hi|hello|hey)[!. ]*$/i.test(s)) || history[0] || '',
  };
  const a = assess(project, history.join('\n'));
  const d = describe(a);
  const { f, risks, tech, database, costs } = a;
  const opening = history.length === 1 ? d.business : f.domain.name + ' — ' + query;
  const parts = [opening, f.domain.workflow + '. ' + f.domain.risk + '.', ...f.domain.related];
  if (f.capabilities.length && history.length === 1)
    parts.push(list(f.capabilities.map((c) => c.title + '. ' + c.test + '.')));
  if (f.questions.length) parts.push('**Decisions to clarify**\n' + list(f.questions.slice(0, 3)));
  const vague =
    f.domain.name === 'General' &&
    !f.users &&
    !f.team &&
    !f.offline &&
    !f.burst &&
    !f.has(/database|sql|architectur|stack|api|service/i);
  const focused =
    /cost|budget|pric|scal|database|sqlite|storage|security|threat|compliance|adr\b|api\b|test|roadmap|sprint/i.test(
      query,
    );
  if (!vague || focused) {
    parts.push('**Sizing assumptions** — ' + f.assumptions.join(', ') + '.');
    if (risks.length > 3) parts.push(list(risks.slice(0, -3)));
    if (/cost|budget|pric|hosting/i.test(query))
      parts.push(d.cost, list(costs.breakdown.map((x) => x.category + ' $' + x.monthly + ' — ' + x.notes)));
    if (/scal|\bload|traffic|concurrent|growth/i.test(query)) parts.push(list(a.scale));
    if (
      /database|sqlite|storage|postgres|mongo|mysql|redis|neo4j|cassandra|firebase|supabase|cockroach|vector/i.test(
        query,
      )
    ) {
      parts.push(
        '**Storage candidates**\n' +
          list(
            database.options
              .filter(
                (x, i) =>
                  i < 3 ||
                  /all|every/i.test(query) ||
                  query.toLowerCase().includes(x.name.toLowerCase().split(' ')[0]),
              )
              .map((x) => x.name + ' — ' + x.justification + '. ' + x.scaling + '. ' + x.cost),
          ),
        database.recommended + ': ' + database.whyItWins,
      );
    }
    if (/security|threat|compliance|auth|owasp/i.test(query)) {
      const audit = security(a);
      parts.push(
        list([
          ...audit.recommendations,
          audit.secrets,
          audit.rateLimiting,
          ...audit.owaspTop10.map((o) => o.risk + ': ' + o.mitigation),
        ]),
      );
    }
    if (/api\b/i.test(query))
      parts.push(
        'POST /' +
          f.domain.entity.toLowerCase() +
          's with an idempotency key. Authorize ' +
          f.domain.actor +
          ' before committing. Return 201 on creation and 409 on conflicting reuse.',
      );
    if (/roadmap|sprint|test|continue/i.test(query) || input.mode === 'continue')
      parts.push('**Delivery gates**\n' + list([...d.next, ...a.scale]));
    if (/\badr(s)?\b|decision record/i.test(query))
      parts.push(
        '**ADR — ' +
          f.domain.entity +
          ' service boundaries (proposed)**\n' +
          list([
            'Problem: ' + f.domain.workflow,
            'Alternatives: ' +
              a.choices
                .slice(1)
                .map((c) => c.name)
                .join(', '),
            'Decision: ' + d.decision,
            'Consequence: ' + a.architecture.bad,
            'Revisit when: ' + a.architecture.scale,
          ]),
      );
    if (!focused || /architecture|adr\b|compare|stack/i.test(query)) {
      parts.push(
        '**Architecture comparison**\n' + list(d.comparison.slice(0, 3)),
        '**Provisional decision** — ' + d.decision,
        d.stack + '. ' + tech.whyItWins + '. ' + database.whyItWins,
        d.cost,
      );
    }
    parts.push(list(d.evidence.slice(0, 2)));
    if (!input.generating) parts.push('**Next decision** — ' + d.next[0]);
  }
  parts.push(d.confidence);
  return { a, d, content: parts.join('\n\n') };
}
