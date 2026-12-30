import { generateDeveloperPackage } from './devPackageGenerator.js';
function detectSignals(text, domain = '') {
    const hay = `${text} ${domain}`.toLowerCase();
    const isFintech = /fin|pay|bank|wallet|ledger|invoice|billing|tax|crypto|accounting/.test(hay);
    const isHealth = /health|med|clinic|patient|hospital|doctor|hipaa|pharma|wellness/.test(hay);
    const isEdu = /edu|school|university|campus|student|course|lms|learn|quiz|teacher/.test(hay);
    const isEcommerce = /shop|store|cart|commerce|market|order|vendor|inventory|checkout/.test(hay);
    const isRealtime = /chat|realtime|real-time|live|collab|stream|socket|notification|track/.test(hay);
    const isAi = /ai|llm|agent|ml|rag|vector|embedding|gpt|gemini|copilot|recommend/.test(hay);
    const isEnterprise = /enterprise|multi-tenant|b2b|sso|audit|rbac|compliance|soc2/.test(hay);
    const isHighScale = /million|high scale|global|massive|100k|1m|distributed|multi-region/.test(hay);
    const compliance = ['OWASP Top 10'];
    if (isFintech)
        compliance.push('PCI-DSS', 'SOC 2 Type II');
    if (isHealth)
        compliance.push('HIPAA', 'GDPR');
    if (isEdu)
        compliance.push('FERPA', 'GDPR');
    if (isEnterprise || !isEdu)
        compliance.push('GDPR');
    return {
        isFintech,
        isHealth,
        isEdu,
        isEcommerce,
        isRealtime,
        isAi,
        isEnterprise,
        isHighScale,
        compliance: Array.from(new Set(compliance)),
    };
}
export function buildOfflineReasoningTrace(prompt, project) {
    const sig = detectSignals(`${prompt} ${project?.ideaPrompt || ''}`, project?.domain || '');
    const confidence = sig.isHighScale || sig.isFintech || sig.isHealth ? 86 : 91;
    return [
        {
            step: 1,
            name: 'Requirement Analysis',
            status: 'complete',
            summary: `Extracted core actors, domain invariants, and ${sig.compliance.join(', ')} obligations for ${project?.name || 'the target system'}.`,
            details: [
                `Domain profile: ${project?.domain || 'Web SaaS'}`,
                sig.isEnterprise ? 'Multi-tenant isolation and RBAC required.' : 'Standard role-based access control with admin separation.',
                sig.isRealtime ? 'Low-latency bidirectional updates detected.' : 'Request/response HTTP with SSE for long operations.',
            ],
        },
        {
            step: 2,
            name: 'Architecture Evaluation',
            status: 'complete',
            summary: 'Selected Modular Monolith + Async Worker architecture over premature microservices.',
            details: [
                'Lower operational complexity and faster MVP delivery.',
                'Clear domain module boundaries allow selective extraction later.',
                'Dedicated worker process isolates heavy export/AI/notification jobs.',
            ],
        },
        {
            step: 3,
            name: 'Technology Comparison',
            status: 'complete',
            summary: 'Evaluated 10 frameworks across velocity, scalability, ecosystem, and maintenance cost.',
            details: [
                'Frontend winner: React 19 + TypeScript + Vite for rich interactive workspace UX.',
                'Backend winner: Node.js + Express + TypeScript (shared language & SSE streaming).',
                'Rejected heavy enterprise stacks for MVP due to higher setup overhead.',
            ],
        },
        {
            step: 4,
            name: 'Database Comparison',
            status: 'complete',
            summary: 'Compared PostgreSQL, MySQL, MongoDB, SQLite, Supabase, and Firestore.',
            details: [
                'PostgreSQL wins for ACID transactions, JSONB flexibility, relational integrity, and pgvector readiness.',
                'Redis complements Postgres for rate limiting, caching, and BullMQ queues.',
            ],
        },
        {
            step: 5,
            name: 'Security Analysis',
            status: sig.isFintech || sig.isHealth ? 'warning' : 'complete',
            summary: 'Applied defense-in-depth with JWT rotation, TOTP 2FA, AES-256-GCM secrets encryption, and OWASP Top 10 controls.',
            details: [
                'TOTP 2FA with hashed recovery codes mitigates credential stuffing.',
                'Zod schema validation + parameterized Prisma queries prevent injection.',
                ...(sig.isFintech ? ['PCI-DSS scope minimized via hosted tokenization provider.'] : []),
                ...(sig.isHealth ? ['Encrypt PHI fields separately with KMS-managed keys.'] : []),
            ],
        },
        {
            step: 6,
            name: 'Performance Analysis',
            status: 'complete',
            summary: 'Targeted P95 API latency < 220ms using composite indexes, Redis caching, and pagination.',
            details: [
                'Offload PDF/DOCX/ZIP exports and AI calls to background queues.',
                'Code-split heavy visualization bundles (Monaco, Mermaid, Recharts).',
            ],
        },
        {
            step: 7,
            name: 'Cost Analysis',
            status: 'complete',
            summary: 'Estimated lean startup infrastructure baseline around $115–$290/month with predictable scaling curves.',
            details: [
                'Single managed Postgres + Redis keeps fixed costs low.',
                'AI spend governed by per-user token tracking and offline fallback.',
            ],
        },
        {
            step: 8,
            name: 'Risk Analysis',
            status: 'complete',
            summary: 'Identified top risks across technical, security, business, and deployment categories with mitigations.',
            details: [
                'Primary technical risk: N+1 queries and unindexed filters as records grow.',
                'Primary security risk: Token theft or misconfigured CORS in production.',
            ],
        },
        {
            step: 9,
            name: 'Tradeoffs',
            status: 'complete',
            summary: 'Balanced time-to-market, maintainability, and strict compliance boundaries.',
            details: [
                'Accepted shared DB instance initially in exchange for simpler migrations & lower cost.',
                'Chose REST/OpenAPI + SSE over GraphQL to simplify caching and debugging.',
            ],
        },
        {
            step: 10,
            name: 'Recommendation',
            status: 'complete',
            summary: 'Proceed with React + TypeScript + Express + Prisma + PostgreSQL + Redis/BullMQ + Docker.',
            details: [
                'Provides investor-ready reliability without slowing a small engineering team.',
                'Supports seamless evolution from MVP to multi-region SaaS.',
            ],
        },
        {
            step: 11,
            name: 'Confidence Score',
            status: 'complete',
            summary: `Architectural confidence: ${confidence}/100 based on requirement clarity and proven stack fit.`,
            details: [
                'Score reflects strong alignment between domain constraints and selected architecture.',
                'Re-evaluate once real traffic telemetry and user feedback arrive.',
            ],
            score: confidence,
        },
    ];
}
function buildTechStackAnalysis(project, sig) {
    const options = [
        {
            name: 'React',
            layer: 'Frontend',
            fitScore: 95,
            developerVelocity: 93,
            scalability: 92,
            ecosystem: 99,
            learningCurve: 82,
            maintenanceCost: 85,
            pros: ['Largest component ecosystem', 'Excellent TypeScript & rich editor support', 'Mature testing and hiring pool'],
            cons: ['Requires choosing routing & state libraries', 'Manual bundle splitting discipline'],
            recommended: true,
            justification: `Best fit for ${project.name}'s interactive workspace, charts, diagrams, and responsive dashboard UX.`,
        },
        {
            name: 'Vue',
            layer: 'Frontend',
            fitScore: 84,
            developerVelocity: 90,
            scalability: 84,
            ecosystem: 82,
            learningCurve: 91,
            maintenanceCost: 86,
            pros: ['Approachable template syntax', 'Cohesive official tooling (Pinia, Router)'],
            cons: ['Smaller enterprise editor/visualization ecosystem than React'],
            recommended: false,
            justification: 'Strong ergonomic option, but fewer specialized SaaS workspace libraries than React.',
        },
        {
            name: 'Angular',
            layer: 'Frontend',
            fitScore: 76,
            developerVelocity: 70,
            scalability: 90,
            ecosystem: 81,
            learningCurve: 60,
            maintenanceCost: 78,
            pros: ['Batteries-included enterprise architecture', 'Strict DI and conventions'],
            cons: ['Higher boilerplate and steeper onboarding for lean teams'],
            recommended: false,
            justification: 'Excessive ceremony for rapid product iteration unless the team is already Angular-standardized.',
        },
        {
            name: 'Next.js',
            layer: 'Full-stack',
            fitScore: 89,
            developerVelocity: 91,
            scalability: 90,
            ecosystem: 95,
            learningCurve: 78,
            maintenanceCost: 80,
            pros: ['Built-in SSR/SSG for SEO marketing pages', 'Great Vercel deployment DX'],
            cons: ['Tighter coupling between UI and API when you need dedicated BullMQ workers'],
            recommended: false,
            justification: 'Great for SEO-heavy apps; dedicated Vite SPA + Express API cleanly separates long-running worker/export jobs.',
        },
        {
            name: 'Express',
            layer: 'Backend',
            fitScore: 93,
            developerVelocity: 94,
            scalability: 88,
            ecosystem: 96,
            learningCurve: 92,
            maintenanceCost: 86,
            pros: ['Shared TypeScript with frontend', 'First-class SSE streaming & middleware ecosystem', 'Tiny runtime footprint'],
            cons: ['Minimal built-in structure — requires disciplined architecture conventions'],
            recommended: true,
            justification: 'Provides fast iteration, simple SSE streaming, clean OpenAPI layering, and effortless BullMQ integration.',
        },
        {
            name: 'NestJS',
            layer: 'Backend',
            fitScore: sig.isEnterprise ? 91 : 86,
            developerVelocity: 80,
            scalability: 92,
            ecosystem: 88,
            learningCurve: 70,
            maintenanceCost: 84,
            pros: ['Opinionated DI modules & decorators', 'Built-in OpenAPI & microservice adapters'],
            cons: ['More boilerplate for fast MVP delivery'],
            recommended: false,
            justification: 'Excellent upgrade path when engineering team exceeds 10+ backend developers.',
        },
        {
            name: 'Laravel',
            layer: 'Backend',
            fitScore: 79,
            developerVelocity: 89,
            scalability: 78,
            ecosystem: 84,
            learningCurve: 85,
            maintenanceCost: 82,
            pros: ['Super fast CRUD scaffolding', 'Mature queue and auth ecosystem'],
            cons: ['Splits codebase across PHP + TypeScript', 'Weaker native streaming/AI SDK parity'],
            recommended: false,
            justification: 'Productive for PHP teams, but introduces dual-language overhead with a TypeScript frontend.',
        },
        {
            name: 'Django',
            layer: 'Backend',
            fitScore: sig.isAi ? 87 : 78,
            developerVelocity: 85,
            scalability: 82,
            ecosystem: 86,
            learningCurve: 83,
            maintenanceCost: 81,
            pros: ['Built-in admin panel & ORM', 'Direct Python AI/ML ecosystem access'],
            cons: ['Synchronous defaults require extra setup for SSE/websockets', 'Dual-language frontend/backend'],
            recommended: false,
            justification: 'Strong candidate if heavy custom ML training is core; less ideal for pure product SaaS.',
        },
        {
            name: 'Spring Boot',
            layer: 'Backend',
            fitScore: sig.isFintech && sig.isHighScale ? 88 : 74,
            developerVelocity: 66,
            scalability: 95,
            ecosystem: 90,
            learningCurve: 58,
            maintenanceCost: 75,
            pros: ['Rock-solid JVM concurrency & enterprise security', 'Proven at extreme financial scale'],
            cons: ['Higher memory footprint & slower iteration cycle for MVPs'],
            recommended: false,
            justification: 'Best suited for large regulated enterprises with dedicated JVM platform engineers.',
        },
        {
            name: 'ASP.NET',
            layer: 'Backend',
            fitScore: 75,
            developerVelocity: 74,
            scalability: 94,
            ecosystem: 85,
            learningCurve: 68,
            maintenanceCost: 79,
            pros: ['High throughput & strong typing with C#', 'First-class Azure enterprise integration'],
            cons: ['Dual-language stack & smaller indie SaaS hosting ecosystem'],
            recommended: false,
            justification: 'Compelling for Microsoft-centric orgs, otherwise TypeScript end-to-end wins on velocity.',
        },
    ];
    return {
        recommendedFrontend: 'React 19 + TypeScript + Vite',
        recommendedBackend: 'Node.js + Express + TypeScript',
        whyItWins: `End-to-end TypeScript across React 19 and Express maximizes engineering velocity for ${project.name}, enables shared Zod validation schemas, supports low-latency SSE streaming, and pairs cleanly with Prisma ORM, Redis, and BullMQ background workers without dual-language friction.`,
        options,
    };
}
function buildDatabaseAnalysis(project, sig) {
    const options = [
        {
            name: 'PostgreSQL',
            type: 'Relational',
            fitScore: 96,
            pros: ['Full ACID compliance & referential integrity', 'JSONB for semi-structured payloads', 'Mature indexing (GIN, B-Tree) & pgvector AI support'],
            cons: ['Vertical scaling ceiling before read replicas/partitioning', 'Requires disciplined migration hygiene'],
            scaling: 'Read replicas, connection pooling (PgBouncer), table partitioning, and horizontal sharding via Citus.',
            cost: '$15–$120/mo managed startup tier; predictable scaling.',
            complexity: 'Medium',
            recommended: true,
            justification: `Best all-around production database for ${project.name}: combines relational rigor (users, sessions, RBAC, audit logs) with JSONB flexibility.`,
        },
        {
            name: 'MySQL',
            type: 'Relational',
            fitScore: 84,
            pros: ['Ubiquitous hosting & operational familiarity', 'Fast simple read workloads'],
            cons: ['Less expressive JSON querying and CTE/index feature set than PostgreSQL'],
            scaling: 'Read replicas, Vitess horizontal sharding, ProxySQL pooling.',
            cost: '$15–$100/mo managed.',
            complexity: 'Medium',
            recommended: false,
            justification: 'Solid relational engine, though PostgreSQL offers superior JSONB and analytics capabilities.',
        },
        {
            name: 'MongoDB',
            type: 'Document',
            fitScore: 72,
            pros: ['Schema-flexible nested documents', 'Horizontal sharding built into Atlas'],
            cons: ['Weaker multi-entity joins & relational constraints', 'Risk of unbounded document growth and duplicated state'],
            scaling: 'Replica sets and shard keys; requires careful query pattern planning.',
            cost: '$25–$180/mo Atlas production tiers.',
            complexity: 'Medium',
            recommended: false,
            justification: `Domain entities in ${project.domain} are heavily relational (users, roles, logs, workspaces), making joins expensive in MongoDB.`,
        },
        {
            name: 'SQLite',
            type: 'Embedded',
            fitScore: 62,
            pros: ['Zero operational setup', 'Ultra-fast local reads for prototypes and CLI tools'],
            cons: ['Single-writer lock limits concurrent SaaS writes', 'No native multi-node high availability'],
            scaling: 'Best for single-node apps or edge read replicas (LiteFS/Turso).',
            cost: '$0 embedded (storage only).',
            complexity: 'Low',
            recommended: false,
            justification: 'Ideal for local prototypes or edge read caches, not recommended as primary multi-user SaaS DB.',
        },
        {
            name: 'Supabase',
            type: 'BaaS',
            fitScore: sig.isHighScale ? 81 : 88,
            pros: ['Managed PostgreSQL + Auth + Storage + Realtime', 'Fast MVP bootstrapping'],
            cons: ['Potential vendor/platform coupling if relying heavily on client SDKs'],
            scaling: 'Scales on underlying PostgreSQL instances with Supavisor pooling.',
            cost: '$25–$150/mo Pro tier; watch egress bandwidth.',
            complexity: 'Low',
            recommended: false,
            justification: 'Great managed PostgreSQL host! Use it for infrastructure while keeping auth/API logic inside your Express backend.',
        },
        {
            name: 'Firestore',
            type: 'Document',
            fitScore: 69,
            pros: ['Serverless autoscaling & realtime client sync', 'Tight GCP/Firebase integration'],
            cons: ['Complex ad-hoc querying & reporting limitations', 'Per-read pricing can spike unpredictably'],
            scaling: 'Automatic serverless scaling with hot-partition caveats.',
            cost: 'Pay-per-op; unpredictable at high analytics/search read volume.',
            complexity: 'Low',
            recommended: false,
            justification: 'Unpredictable query costs and weak relational aggregations make PostgreSQL safer for SaaS billing & analytics.',
        },
    ];
    return {
        recommended: 'PostgreSQL 16 (with Redis 7 for caching & queues)',
        whyItWins: `PostgreSQL delivers strict transactional guarantees for ${project.name}'s core domain data, rich JSONB support for flexible specs, full-text indexing, and zero vendor lock-in. Pairing it with Redis offloads ephemeral rate limits, caches, and BullMQ queues.`,
        options,
    };
}
function buildAnalysis(project, sig) {
    const techStackJson = buildTechStackAnalysis(project, sig);
    const databaseJson = buildDatabaseAnalysis(project, sig);
    const monthlyHosting = sig.isHighScale ? 240 : 45;
    const monthlyDb = sig.isHighScale ? 180 : 35;
    const monthlyRedis = sig.isHighScale ? 60 : 15;
    const monthlyAi = sig.isAi ? 150 : 40;
    const monthlyStorage = 12;
    const monthlyBandwidth = sig.isHighScale ? 75 : 18;
    const monthlyMonitoring = 29;
    const breakdown = [
        { category: 'Application Hosting (API + Worker + CDN)', monthly: monthlyHosting, annual: monthlyHosting * 12, notes: 'Containerized Node.js API & worker + static edge CDN' },
        { category: 'Managed PostgreSQL Database', monthly: monthlyDb, annual: monthlyDb * 12, notes: 'Automated daily backups, PITR & connection pooling' },
        { category: 'Redis (Cache & BullMQ Queues)', monthly: monthlyRedis, annual: monthlyRedis * 12, notes: 'Managed Redis 7 instance with AOF persistence' },
        { category: 'AI Provider Usage', monthly: monthlyAi, annual: monthlyAi * 12, notes: 'Token-budgeted inference with offline fallback' },
        { category: 'Object Storage (Exports & Assets)', monthly: monthlyStorage, annual: monthlyStorage * 12, notes: 'S3-compatible encrypted bucket with lifecycle rules' },
        { category: 'Bandwidth & DNS / WAF', monthly: monthlyBandwidth, annual: monthlyBandwidth * 12, notes: 'TLS termination, DDoS shield & CDN egress' },
        { category: 'Monitoring, Logs & Error Tracking', monthly: monthlyMonitoring, annual: monthlyMonitoring * 12, notes: 'Centralized logs, uptime probes & alerts' },
    ];
    const monthlyTotal = breakdown.reduce((s, b) => s + b.monthly, 0);
    const risksJson = [
        {
            id: 'RSK-01',
            category: 'Technical',
            title: 'Database Query Degradation at Scale',
            description: `Unindexed filters and N+1 queries on ${project.name} dashboards can spike P95 latency as data grows past 100k rows.`,
            likelihood: 'Medium',
            impact: 'High',
            score: 6,
            mitigation: 'Enforce composite indexes, cursor pagination, query plans in CI, and Redis read-through caching for hot summaries.',
        },
        {
            id: 'RSK-02',
            category: 'Security',
            title: 'Account Takeover & Token Theft',
            description: 'Weak password reuse or leaked long-lived tokens could expose tenant workspace data.',
            likelihood: 'Medium',
            impact: 'High',
            score: 6,
            mitigation: 'Mandatory short-lived JWT access tokens (15m), refresh rotation with reuse detection, TOTP 2FA, and strict rate limits.',
        },
        {
            id: 'RSK-03',
            category: 'Business',
            title: 'AI Provider Cost or Latency Spikes',
            description: 'Unbounded LLM calls or upstream API outages can degrade UX and blow monthly gross margins.',
            likelihood: 'Medium',
            impact: 'Medium',
            score: 4,
            mitigation: 'Provider abstraction layer, prompt token logging, per-tier quotas, streaming responses, and offline rule engine fallback.',
        },
        {
            id: 'RSK-04',
            category: 'Deployment',
            title: 'Zero-Downtime Schema Migration Failures',
            description: 'Destructive database migrations can lock tables or break running containers during deploy.',
            likelihood: 'Low',
            impact: 'High',
            score: 3,
            mitigation: 'Expand-and-contract migration pattern, automated pre-deploy snapshots, and rollback runbooks.',
        },
        {
            id: 'RSK-05',
            category: 'Security',
            title: 'Data Privacy & Compliance Drift',
            description: `Changes touching user PII could inadvertently violate ${sig.compliance.join(', ')}.`,
            likelihood: 'Low',
            impact: 'High',
            score: 3,
            mitigation: 'Maintain audit logs, field-level encryption for secrets, automated dependency scanning, and retention policies.',
        },
        {
            id: 'RSK-06',
            category: 'Business',
            title: 'Scope Creep Before MVP Launch',
            description: 'Building non-essential features delays customer validation and engineering feedback loops.',
            likelihood: 'High',
            impact: 'Medium',
            score: 6,
            mitigation: 'Lock P0 functional requirements inside sprint milestones and track deferred ideas in Section 17.',
        },
    ];
    return {
        techStackJson,
        databaseJson,
        securityJson: {
            overallScore: 92,
            authentication: 'bcrypt password hashing (cost ≥ 10), short-lived JWT access tokens (15m), opaque hashed refresh tokens with rotation, plus mandatory-capable RFC 6238 TOTP 2FA with 8 single-use hashed recovery codes.',
            authorization: 'Strict server-side RBAC middleware (`USER`, `ADMIN`) plus resource-ownership checks on every project/session/export endpoint preventing IDOR.',
            owaspTop10: [
                { id: 'A01', risk: 'Broken Access Control', severity: 'High', mitigation: 'Ownership checks & RBAC middleware on every route', status: 'Covered' },
                { id: 'A02', risk: 'Cryptographic Failures', severity: 'High', mitigation: 'bcrypt + AES-256-GCM at rest + TLS 1.3 in transit', status: 'Covered' },
                { id: 'A03', risk: 'Injection', severity: 'High', mitigation: 'Zod validation + parameterized Prisma ORM queries', status: 'Covered' },
                { id: 'A04', risk: 'Insecure Design', severity: 'Medium', mitigation: 'Threat modeling via ADR & Review Engine gates', status: 'Covered' },
                { id: 'A05', risk: 'Security Misconfiguration', severity: 'Medium', mitigation: 'Helmet headers, strict CORS allowlist & validated env', status: 'Covered' },
                { id: 'A06', risk: 'Vulnerable Components', severity: 'Medium', mitigation: 'Automated CI dependency audits & pinned lockfiles', status: 'Planned' },
                { id: 'A07', risk: 'Identification & Auth Failures', severity: 'High', mitigation: 'TOTP 2FA, rate-limited login & session revocation', status: 'Covered' },
                { id: 'A08', risk: 'Software & Data Integrity', severity: 'Medium', mitigation: 'Immutable Docker images & lockfile integrity', status: 'Covered' },
                { id: 'A09', risk: 'Logging & Monitoring Failures', severity: 'Medium', mitigation: 'Winston structured logs + Security AuditLog table', status: 'Covered' },
                { id: 'A10', risk: 'Server-Side Request Forgery', severity: 'Medium', mitigation: 'Allowlisted AI provider base URLs & strict timeouts', status: 'Planned' },
            ],
            rateLimiting: 'Sliding window rate limiter via express-rate-limit (global API + tighter auth/2FA endpoint limits); swap to Redis store for multi-replica clusters.',
            encryption: 'TLS 1.3 in transit; AES-256-GCM authenticated encryption at rest for user AI API keys and TOTP 2FA secrets.',
            validation: 'Strict Zod schemas on request bodies, params, and environment variables rejecting unknown or malformed inputs with 400 responses.',
            secrets: 'Zero hardcoded production secrets; loaded from environment/secret manager, masked in API responses (`sk-••••abcd`).',
            sessions: 'Database-tracked device sessions with IP, user-agent, last-seen timestamps, individual revoke, and one-click Logout Everywhere.',
            recommendations: [
                'Require 2FA enforcement for all ADMIN accounts in production.',
                'Rotate JWT signing keys and encryption keys every 90–180 days.',
                'Enable automated SAST/dependency scanning in GitHub Actions.',
                'Add Content-Security-Policy tuning once deployed behind final domain.',
            ],
        },
        performanceJson: {
            estimatedLatencyP50Ms: 65,
            estimatedLatencyP95Ms: 185,
            estimatedLatencyP99Ms: 340,
            targetThroughputRps: sig.isHighScale ? 2500 : 450,
            cachingStrategy: [
                { layer: 'Edge / CDN', technology: 'Cloudflare / Nginx', ttl: '1 year (hashed assets)', purpose: 'Static JS, CSS, font & image delivery' },
                { layer: 'Client Query Cache', technology: 'TanStack Query', ttl: '30–120s staleTime', purpose: 'Instant navigation & optimistic updates' },
                { layer: 'Application Cache', technology: 'Redis 7', ttl: '5 minutes', purpose: 'Dashboard statistics, session lookups & read-heavy summaries' },
                { layer: 'Database', technology: 'PostgreSQL Shared Buffers', ttl: 'Managed', purpose: 'Hot index & working set caching' },
            ],
            indexes: [
                { table: 'Project', columns: ['ownerId', 'updatedAt'], type: 'B-Tree', reason: 'Fast dashboard recent project queries' },
                { table: 'BlueprintSection', columns: ['blueprintId', 'sectionNo'], type: 'Unique', reason: 'O(1) section lookup & autosave updates' },
                { table: 'Session', columns: ['userId', 'isRevoked'], type: 'B-Tree', reason: 'Rapid auth revocation & session list checks' },
                { table: 'PromptLog', columns: ['provider', 'createdAt'], type: 'B-Tree', reason: 'Admin analytics time-series aggregations' },
            ],
            queues: [
                { name: 'blueprint-generation', purpose: 'Async multi-engine blueprint synthesis', concurrency: 4, retryPolicy: '3 retries, exponential backoff' },
                { name: 'export-processing', purpose: 'PDF / DOCX / ZIP bundle rendering', concurrency: 6, retryPolicy: '2 retries, 5s delay' },
                { name: 'notifications', purpose: 'Email verification, reset & alert delivery', concurrency: 10, retryPolicy: '5 retries, exponential backoff' },
            ],
            backgroundJobs: [
                'Full 17-section blueprint generation & analysis recomputation',
                'Heavy export artifact creation (PDF, DOCX, ZIP)',
                'Expired refresh token & password reset token cleanup',
                'Daily usage metrics rollup for Admin analytics',
            ],
            horizontalScaling: [
                'Stateless Express API containers scale behind load balancer',
                'Redis-backed rate limiting and BullMQ queue prevent duplicate work',
                'PostgreSQL read replicas absorb analytics and dashboard traffic',
                'Dedicated worker pool scales independently of HTTP traffic',
            ],
        },
        risksJson,
        costsJson: {
            currency: 'USD',
            tier: sig.isHighScale ? 'Growth' : 'Startup',
            monthlyTotal,
            annualTotal: monthlyTotal * 12,
            breakdown,
            optimizationTips: [
                'Cache repeated dashboard queries and static blueprint reads in Redis.',
                'Use smaller/faster models (e.g., Gemini Flash / GPT-4o-mini) for drafts and reserve frontier models for reviews.',
                'Enable S3 lifecycle rules to expire temporary export ZIP archives after 7 days.',
                'Commit to reserved database capacity once steady-state load stabilizes.',
            ],
        },
        reviewJson: {
            overallScore: 89,
            grade: 'A-',
            summary: `${project.name} exhibits a cohesive, production-ready modular monolith architecture with strong security hygiene (including TOTP 2FA and encrypted secrets), clear separation of async workloads, and pragmatic cost structure.`,
            strengths: [
                'Defensible tech stack selection grounded in explicit multi-framework tradeoffs',
                'Defense-in-depth security posture covering OWASP Top 10, RBAC, rotation & 2FA',
                'Clean modular boundaries enable fast onboarding and future service extraction',
                'Developer package and OpenAPI contract eliminate ambiguity during sprint kickoff',
            ],
            weaknesses: [
                {
                    area: 'Observability',
                    severity: 'Medium',
                    detail: 'Distributed tracing (OpenTelemetry) is recommended before multi-service growth.',
                    suggestion: 'Add OpenTelemetry HTTP/Prisma instrumentation when scaling beyond 2 replicas.',
                },
                {
                    area: 'Email Delivery',
                    severity: 'Low',
                    detail: 'Verification & reset emails use a log adapter in dev mode.',
                    suggestion: 'Wire Resend, Postmark, or SES credentials via env vars before public launch.',
                },
                {
                    area: 'Search',
                    severity: 'Low',
                    detail: 'Filtering uses standard relational queries.',
                    suggestion: 'Add PostgreSQL GIN full-text search index or Meilisearch past 50k records.',
                },
            ],
            scalabilityPrediction: {
                users1k: 'Effortless on a single API + worker container and entry managed PostgreSQL ($100–$180/mo).',
                users100k: 'Add 2–4 stateless API replicas, PgBouncer pooling, Redis cluster cache, and read replica (~$600–$1,200/mo).',
                users1m: 'Partition high-volume audit/log tables, introduce CDN caching for public views, and extract compute-heavy workers.',
                bottleneck: 'Heavy concurrent PDF/ZIP exports and unindexed analytics queries if not offloaded to queues/replicas.',
            },
            suggestedImprovements: [
                'Add automated load testing (k6) to CI staging pipeline prior to major releases.',
                'Implement organization-level multi-tenancy billing hooks if launching paid SaaS tiers.',
                'Enable automated database backup restore drills every quarter.',
            ],
            readinessChecklist: [
                { item: 'Core requirements & user roles documented', passed: true },
                { item: '17 engineering blueprint sections generated', passed: true },
                { item: '2FA (TOTP) & refresh token rotation designed', passed: true },
                { item: 'OWASP Top 10 mitigations mapped', passed: true },
                { item: 'CI/CD pipeline & Docker Compose ready', passed: true },
                { item: 'OpenTelemetry distributed tracing configured', passed: false },
            ],
        },
    };
}
function buildAdrs(project) {
    return [
        {
            adrCode: 'ADR-001',
            title: 'Adopt Modular Monolith with Dedicated Background Worker',
            status: 'Accepted',
            context: `${project.name} requires fast initial delivery, clean domain boundaries, and isolated processing for long-running exports and AI tasks.`,
            decision: 'Deploy a single TypeScript modular monolith backend paired with a separate BullMQ worker process sharing the same codebase.',
            options: [
                { name: 'Modular Monolith + Worker', summary: 'Shared types, transactional consistency, simple deploy', selected: true },
                { name: 'Microservices from Day 1', summary: 'Independent deploys, high network/ops complexity', selected: false },
                { name: 'Serverless Functions Only', summary: 'Zero idle cost, cold starts & timeout limits for exports', selected: false },
            ],
            chosenSolution: 'Modular Monolith + Dedicated Worker Process',
            consequences: {
                positive: ['Faster shipping velocity', 'Single database transaction boundary', 'Zero distributed debugging tax'],
                negative: ['Deployments release all modules together'],
                neutral: ['Extract high-load modules later if telemetry justifies it'],
            },
        },
        {
            adrCode: 'ADR-002',
            title: 'Standardize on PostgreSQL 16 + Prisma ORM',
            status: 'Accepted',
            context: `Data models in ${project.domain} involve relational ownership, audit trails, RBAC, and flexible structured JSON metadata.`,
            decision: 'Use PostgreSQL 16 as the system of record with Prisma ORM for type-safe migrations and query generation.',
            options: [
                { name: 'PostgreSQL 16', summary: 'ACID, JSONB, GIN indexes, pgvector ready', selected: true },
                { name: 'MongoDB', summary: 'Schema flexibility, weaker relational integrity', selected: false },
                { name: 'MySQL 8', summary: 'Solid relational engine, weaker JSONB tooling', selected: false },
            ],
            chosenSolution: 'PostgreSQL 16 with Prisma ORM',
            consequences: {
                positive: ['Strong data integrity guarantees', 'Type-safe schema migrations', 'Easy future AI vector search'],
                negative: ['Requires connection pooling under heavy serverless spikes'],
                neutral: ['Add read replicas once analytics load climbs'],
            },
        },
        {
            adrCode: 'ADR-003',
            title: 'Implement Multi-Factor Authentication (TOTP 2FA) & Token Rotation',
            status: 'Accepted',
            context: 'Enterprise SaaS users require protection against credential stuffing, phishing, and stale stolen sessions.',
            decision: 'Pair short-lived JWT access tokens (15m) with rotating hashed refresh tokens and RFC 6238 TOTP 2FA with encrypted secrets and hashed backup codes.',
            options: [
                { name: 'JWT + Rotation + TOTP 2FA', summary: 'Stateless speed + revocable sessions + strong MFA', selected: true },
                { name: 'Password-only Sessions', summary: 'Lower friction, vulnerable to credential reuse', selected: false },
            ],
            chosenSolution: 'Short-lived JWT + Rotating Refresh Tokens + TOTP 2FA',
            consequences: {
                positive: ['Enterprise-grade security posture', 'Instant session revocation & Logout Everywhere', 'No vendor lock-in'],
                negative: ['Slightly more auth UX steps for 2FA-enabled accounts'],
                neutral: ['WebAuthn/Passkeys can be layered on later'],
            },
        },
        {
            adrCode: 'ADR-004',
            title: 'Abstract AI Providers Behind Unified Strategy Interface',
            status: 'Accepted',
            context: 'Tight coupling to one LLM vendor introduces pricing risk, latency outages, and compliance barriers for self-hosted users.',
            decision: 'Define an AIProvider interface supporting OpenAI, Anthropic, Gemini, Azure OpenAI, Ollama, LM Studio, and an Offline Rule Engine.',
            options: [
                { name: 'Provider Abstraction Layer', summary: 'Switch providers cleanly with zero business logic changes', selected: true },
                { name: 'Single Vendor SDK', summary: 'Faster initial spike, high lock-in risk', selected: false },
            ],
            chosenSolution: 'Strategy-Pattern AI Provider Registry with Offline Fallback',
            consequences: {
                positive: ['Zero downtime fallback', 'User-controlled BYOK encrypted storage', 'Air-gapped local LLM support'],
                negative: ['Lowest-common-denominator interface for niche vendor parameters'],
                neutral: ['Prompt telemetry normalizes usage across providers'],
            },
        },
        {
            adrCode: 'ADR-005',
            title: 'Use REST/OpenAPI + SSE Streaming Over GraphQL',
            status: 'Accepted',
            context: 'Platform requires cacheable CRUD endpoints, file downloads, third-party API docs, and token-by-token AI streaming.',
            decision: 'Expose versioned REST endpoints documented in OpenAPI 3.1 with Server-Sent Events (SSE) for real-time AI streaming.',
            options: [
                { name: 'REST + OpenAPI + SSE', summary: 'Simple caching, standard tooling, native HTTP streaming', selected: true },
                { name: 'GraphQL + Subscriptions', summary: 'Flexible queries, extra complexity for exports & caching', selected: false },
            ],
            chosenSolution: 'REST/OpenAPI 3.1 + SSE',
            consequences: {
                positive: ['Trivial CDN & HTTP caching', 'Straightforward Swagger documentation', 'Reliable browser AbortController cancellation'],
                negative: ['Occasional over-fetching on composite views'],
                neutral: ['Dedicated bundle endpoints reduce round trips'],
            },
        },
    ];
}
function buildDiagrams(project) {
    const safeName = project.name.replace(/["\[\]]/g, '');
    return [
        {
            diagramType: 'architecture',
            title: 'System Architecture Diagram',
            description: 'High-level production topology connecting client, API, worker, AI providers, PostgreSQL, and Redis.',
            mermaidCode: `flowchart LR
  User["Users & Teams"] --> CDN["Web Client (React 19 + Vite)"]
  CDN --> API["Express API (TypeScript)"]
  API --> Auth["Auth / RBAC / TOTP 2FA"]
  API --> PG[("PostgreSQL 16 (Prisma)")]
  API --> Redis[("Redis 7 (Cache & Queues)")]
  Redis --> Worker["BullMQ Worker"]
  Worker --> Exports["PDF / DOCX / ZIP Exports"]
  API --> AIRouter["AI Provider Abstraction"]
  AIRouter --> CloudAI["OpenAI / Anthropic / Gemini"]
  AIRouter --> LocalAI["Ollama / LM Studio"]
  AIRouter --> Offline["Offline Architect Engine"]`,
        },
        {
            diagramType: 'flowchart',
            title: '10-Stage Project Workflow',
            description: 'End-to-end delivery lifecycle from initial idea through developer handoff and completion.',
            mermaidCode: `flowchart TD
  A["1. Create Project"] --> B["2. Requirement Discovery"]
  B --> C["3. Project Understanding"]
  C --> D["4. Architecture Session"]
  D --> E["5. Blueprint Generation"]
  E --> F["6. Review & Critique"]
  F --> G{"Approved?"}
  G -- "Revise" --> E
  G -- "Yes" --> H["7. Approval"]
  H --> I["8. Developer Package"]
  I --> J["9. Multi-Format Export"]
  J --> K["10. Completion"]`,
        },
        {
            diagramType: 'sequence',
            title: 'Authentication & 2FA Login Sequence',
            description: 'Secure login flow with bcrypt verification, TOTP 2FA challenge, and rotating refresh tokens.',
            mermaidCode: `sequenceDiagram
  actor U as User
  participant C as Web Client
  participant A as Express API
  participant DB as PostgreSQL
  U->>C: Submit Email & Password
  C->>A: POST /api/v1/auth/login
  A->>DB: Fetch user & verify bcrypt hash
  alt 2FA Enabled
    A-->>C: 200 { requires2FA, challengeToken }
    U->>C: Enter 6-digit TOTP code
    C->>A: POST /api/v1/auth/2fa/verify-login
    A->>A: Verify RFC 6238 TOTP (or backup code)
  end
  A->>DB: Create Session & hashed RefreshToken
  A-->>C: 200 { accessToken, refreshToken, user }`,
        },
        {
            diagramType: 'erd',
            title: 'Entity Relationship Diagram',
            description: `Core relational schema powering ${safeName}.`,
            mermaidCode: `erDiagram
  USER ||--o{ SESSION : has
  USER ||--o{ PROJECT : owns
  USER ||--o{ PROVIDER_CONFIG : configures
  PROJECT ||--|| REQUIREMENT_SET : extracts
  PROJECT ||--|| BLUEPRINT : generates
  BLUEPRINT ||--o{ BLUEPRINT_SECTION : contains
  BLUEPRINT ||--o{ BLUEPRINT_VERSION : tracks
  PROJECT ||--o{ ADR : records
  PROJECT ||--o{ DIAGRAM : visualizes
  PROJECT ||--|| DEVELOPER_PACKAGE : bundles
  PROJECT ||--o{ EXPORT_JOB : exports
  USER ||--o{ AUDIT_LOG : audits`,
        },
        {
            diagramType: 'deployment',
            title: 'Production Deployment Topology',
            description: 'Containerized Docker/cloud deployment layout with TLS ingress and managed data services.',
            mermaidCode: `flowchart TB
  Internet["HTTPS Traffic (TLS 1.3)"] --> Edge["Reverse Proxy / WAF (Nginx)"]
  Edge --> SPA["Static Client Container"]
  Edge --> API1["API Replica 1 (Port 4000)"]
  Edge --> API2["API Replica 2 (Port 4000)"]
  API1 --> PG[("Managed PostgreSQL 16")]
  API2 --> PG
  API1 --> RD[("Managed Redis 7")]
  API2 --> RD
  RD --> WK["Background Worker Container"]
  WK --> OBJ[("Encrypted Object Storage")]
  WK --> PG`,
        },
        {
            diagramType: 'component',
            title: 'Backend Component Architecture',
            description: 'Layered Express module boundaries separating transport, domain logic, providers, and persistence.',
            mermaidCode: `flowchart LR
  subgraph HTTP["Transport Layer"]
    Routes["Routes (/api/v1)"]
    MW["Middleware (Auth, 2FA, Zod, Limit)"]
    Ctrl["Controllers"]
  end
  subgraph Domain["Service Layer"]
    AuthSvc["Auth & 2FA Service"]
    BpSvc["Blueprint & Engine Service"]
    ExpSvc["Export Service"]
    SessSvc["Session Streaming Service"]
  end
  subgraph Infra["Infrastructure"]
    Repo["Prisma / Repository"]
    Prov["AI Provider Registry"]
    Queue["BullMQ / EventBus"]
  end
  Routes --> MW --> Ctrl
  Ctrl --> AuthSvc & BpSvc & ExpSvc & SessSvc
  AuthSvc & BpSvc & ExpSvc & SessSvc --> Repo
  BpSvc & SessSvc --> Prov
  ExpSvc & BpSvc --> Queue`,
        },
    ];
}
function buildRequirements(project, sig) {
    const timelineWeeks = project.timelineWeeks || (sig.isEnterprise ? 16 : 10);
    return {
        users: [
            `Primary end users engaging with ${project.name}`,
            'Team leads & managers overseeing workflows and approvals',
            'System administrators monitoring usage, security, and health',
        ],
        roles: [
            { name: 'USER', description: 'Standard authenticated workspace member', permissions: ['Create & manage own projects', 'Run architecture sessions', 'Edit & export blueprints'] },
            { name: 'REVIEWER', description: 'Technical lead reviewing architecture quality', permissions: ['Comment & critique blueprints', 'Approve architecture gates', 'View ADRs & risk matrices'] },
            { name: 'ADMIN', description: 'Platform administrator', permissions: ['View usage analytics', 'Monitor AI providers', 'Inspect audit & prompt logs', 'Manage system health'] },
        ],
        businessRules: [
            'Every project progresses through the 10-stage engineering workflow with automatic progress persistence.',
            'No technology recommendation may be finalized without documented justification and tradeoffs.',
            'All edits to blueprint sections generate traceable version snapshots.',
            'Sensitive credentials (API keys, 2FA secrets) are encrypted at rest and never returned in plaintext.',
        ],
        functionalRequirements: [
            { id: 'FR-01', title: 'Authentication & TOTP 2FA', priority: 'P0', description: 'Registration, login, password reset, email verification, refresh token rotation, device sessions, and TOTP 2FA.' },
            { id: 'FR-02', title: 'Project & Idea Intake', priority: 'P0', description: `Structured intake capturing domain, scale, budget, compliance, and goals for ${project.name}.` },
            { id: 'FR-03', title: 'Automated Requirement Extraction', priority: 'P0', description: 'Generate structured JSON covering users, roles, FR/NFR, security, compliance, budget, and timeline.' },
            { id: 'FR-04', title: 'Conversational Architecture Session', priority: 'P0', description: 'Streaming SSE architect chat with reasoning trace, edit, regenerate, stop, and continue controls.' },
            { id: 'FR-05', title: '17-Section Blueprint Studio', priority: 'P0', description: 'Editable sections with autosave, Markdown preview, and restorable version history.' },
            { id: 'FR-06', title: 'Specialized Engineering Engines', priority: 'P1', description: 'Tech stack, database, security, performance, risk, cost, ADR, Mermaid diagrams, and review critique.' },
            { id: 'FR-07', title: 'Developer Package & Exports', priority: 'P1', description: 'Export complete blueprint in Markdown, PDF, DOCX, JSON, and ZIP bundles.' },
            { id: 'FR-08', title: 'Admin & Provider Monitoring', priority: 'P2', description: 'Usage analytics, prompt telemetry, provider testing, and system health diagnostics.' },
        ],
        nonFunctionalRequirements: [
            { category: 'Performance', requirement: 'Fast interactive API responses', target: 'P95 < 220ms' },
            { category: 'Availability', requirement: 'Production SaaS uptime SLA', target: '99.9%' },
            { category: 'Security', requirement: 'OWASP Top 10 & MFA readiness', target: 'TLS 1.3, AES-256-GCM, TOTP 2FA' },
            { category: 'Accessibility', requirement: 'Keyboard navigation & contrast', target: 'WCAG 2.1 AA' },
            { category: 'Maintainability', requirement: 'Modular typed codebase & tests', target: 'Strict TS + ≥80% core service tests' },
        ],
        security: [
            'bcrypt password hashing and short-lived JWT access tokens (15m)',
            'Rotating refresh tokens stored as SHA-256 hashes with device session revocation',
            'Optional/enforced RFC 6238 TOTP 2FA with single-use hashed recovery codes',
            'Helmet headers, rate limiting, strict Zod validation, and AES-256-GCM encryption for secrets',
        ],
        performance: [
            'Redis caching for hot dashboard aggregates and rate limiting',
            'Background job queues (BullMQ) for PDF/DOCX/ZIP exports and async synthesis',
            'Frontend code-splitting and lazy loading for heavy editors/visualizations',
        ],
        scalability: [
            'Stateless horizontally scalable API containers',
            'PostgreSQL connection pooling and read-replica readiness',
            'Decoupled object storage for generated export artifacts',
        ],
        compliance: sig.compliance,
        budget: {
            tier: sig.isHighScale ? 'Growth' : 'Startup',
            monthlyRange: project.budget || (sig.isHighScale ? '$500–$1,200/mo' : '$120–$300/mo'),
            notes: 'Lean infrastructure baseline with predictable pay-as-you-grow scaling.',
        },
        timeline: {
            targetWeeks: timelineWeeks,
            mvpWeeks: Math.max(4, Math.ceil(timelineWeeks * 0.55)),
            phases: [
                { name: 'Foundation & Auth/2FA', weeks: 2 },
                { name: 'Core Domain & Studio', weeks: Math.max(2, Math.ceil(timelineWeeks * 0.35)) },
                { name: 'Engines, Exports & Polish', weeks: Math.max(2, Math.ceil(timelineWeeks * 0.25)) },
                { name: 'QA, Security & Launch', weeks: Math.max(2, timelineWeeks - 2 - Math.ceil(timelineWeeks * 0.6)) },
            ],
        },
        deployment: {
            strategy: project.deploymentTarget || 'Docker Compose / Managed Container Cloud (ECS, Fly.io, Render, or Cloud Run)',
            regions: sig.isHighScale ? ['us-east-1', 'eu-west-1'] : ['primary-region'],
            environments: ['development', 'staging', 'production'],
        },
    };
}
function build17Sections(project, reqs, analysis, sig) {
    const stack = analysis.techStackJson;
    const db = analysis.databaseJson;
    const sec = analysis.securityJson;
    const perf = analysis.performanceJson;
    const costs = analysis.costsJson;
    return [
        {
            sectionNo: 1,
            slug: 'executive-summary',
            title: 'Executive Summary',
            summary: `Strategic overview and architectural direction for ${project.name}.`,
            content: `## ${project.name} — Executive Summary

**${project.name}** is a **${project.domain}** platform designed to deliver: *${project.ideaPrompt}*

### Recommended Architecture
- **Frontend:** ${stack.recommendedFrontend}
- **Backend:** ${stack.recommendedBackend}
- **Database:** ${db.recommended}
- **Async Layer:** Redis 7 + BullMQ worker pool
- **Deployment:** Containerized Docker stack with CI/CD gates

### Why This Blueprint Wins
${stack.whyItWins}

Estimated lean infrastructure baseline: **$${costs.monthlyTotal}/month** (**$${costs.annualTotal}/year**) with an MVP timeline of **${reqs.timeline.mvpWeeks} weeks** and full production release in **${reqs.timeline.targetWeeks} weeks**.`,
        },
        {
            sectionNo: 2,
            slug: 'problem-statement',
            title: 'Problem Statement',
            summary: 'Core user pain points and market gap addressed by the system.',
            content: `## Problem Statement

Teams and users in the **${project.domain}** space struggle with fragmented tooling, inconsistent workflows, and weak engineering visibility. Without a unified, structured platform, execution slows down, rework increases, and critical security or scalability risks slip into production.

### Core Challenges Solved
1. **Fragmentation:** Consolidates fragmented manual processes into one cohesive workspace.
2. **Reliability:** Introduces predictable, auditable workflows with automated validation.
3. **Speed to Production:** Reduces handoff ambiguity through structured outputs and clear contracts.
4. **Trust & Compliance:** Embeds ${sig.compliance.join(', ')} best practices directly into the platform foundation.`,
        },
        {
            sectionNo: 3,
            slug: 'goals',
            title: 'Goals',
            summary: 'Measurable business, engineering, and product objectives.',
            content: `## Strategic & Engineering Goals

### Product Goals
- Launch a polished, intuitive MVP within **${reqs.timeline.mvpWeeks} weeks**.
- Achieve high task-completion rates with clean onboarding, empty states, and fast feedback loops.
- Enable exportable, shareable artifacts ready for immediate execution.

### Technical Goals
- Maintain **P95 API latency < ${perf.estimatedLatencyP95Ms}ms** under normal load.
- Achieve **99.9% uptime** with zero-downtime rolling deployments.
- Enforce defense-in-depth security including **TOTP 2FA**, encrypted secrets, and RBAC.
- Keep unit/integration test coverage **≥ 80%** across core domain services.`,
        },
        {
            sectionNo: 4,
            slug: 'functional-requirements',
            title: 'Functional Requirements',
            summary: 'Prioritized functional capabilities required for MVP and v1.0.',
            content: `## Functional Requirements

| ID | Capability | Priority | Description |
|----|-----------|----------|-------------|
${reqs.functionalRequirements.map((f) => `| ${f.id} | **${f.title}** | ${f.priority} | ${f.description} |`).join('\n')}

### Core Business Rules
${reqs.businessRules.map((r) => `- ${r}`).join('\n')}`,
        },
        {
            sectionNo: 5,
            slug: 'non-functional-requirements',
            title: 'Non Functional Requirements',
            summary: 'Quality attributes covering performance, availability, security, and accessibility.',
            content: `## Non-Functional Requirements

| Category | Requirement | Target SLA |
|----------|-------------|------------|
${reqs.nonFunctionalRequirements.map((n) => `| **${n.category}** | ${n.requirement} | \`${n.target}\` |`).join('\n')}

### Compliance Scope
This architecture proactively aligns with: **${sig.compliance.join(', ')}**.`,
        },
        {
            sectionNo: 6,
            slug: 'user-roles',
            title: 'User Roles',
            summary: 'Role-based access control matrix and permission boundaries.',
            content: `## User Roles & Permissions

${reqs.roles.map((r) => `### ${r.name}\n${r.description}\n${r.permissions.map((p) => `- ${p}`).join('\n')}`).join('\n\n')}`,
        },
        {
            sectionNo: 7,
            slug: 'user-stories',
            title: 'User Stories',
            summary: 'Actionable agile user stories with acceptance criteria.',
            content: `## User Stories

1. **Secure Onboarding:** *As a new user*, I want to register, verify my email, and enable **2FA (TOTP)** so that my workspace stays protected against unauthorized access.
2. **Idea Intake:** *As a builder*, I want to submit my software idea and constraints so the system extracts structured requirements automatically.
3. **Interactive Architecture:** *As a technical lead*, I want to consult the AI Solution Architect with streaming responses and edit/regenerate turns to refine design decisions.
4. **Blueprint Editing:** *As an architect*, I want to edit any of the 17 engineering sections with autosave and restore prior versions.
5. **Developer Handoff:** *As an engineer*, I want to download a complete ZIP/PDF/Markdown/DOCX developer package containing schemas, API contracts, and sprint plans.
6. **Governance:** *As an admin*, I want to monitor usage analytics, AI provider latency, prompt logs, and system health.`,
        },
        {
            sectionNo: 8,
            slug: 'system-architecture',
            title: 'System Architecture',
            summary: 'Modular monolith topology, service boundaries, and communication patterns.',
            content: `## System Architecture

${project.name} uses a **Modular Monolith + Dedicated Worker** architecture designed for velocity today and clean horizontal scale tomorrow.

### Layers
1. **Presentation Layer:** ${stack.recommendedFrontend} SPA with TanStack Query caching, Zustand state, and lazy-loaded feature chunks.
2. **API Gateway / Transport Layer:** ${stack.recommendedBackend} with Helmet, CORS, compression, rate limiting, Zod validation, and OpenAPI 3.1 docs.
3. **Domain Service Layer:** Isolated modules for Auth/2FA, Projects, Blueprint Generation, Sessions, Exports, and Admin Analytics.
4. **AI Provider Abstraction:** Strategy interface swapping cleanly between OpenAI, Anthropic, Gemini, Azure OpenAI, Ollama, LM Studio, and Offline Rule Engine.
5. **Data & Messaging Layer:** ${db.recommended} paired with BullMQ background job queues.

> See the **Diagrams** tab for interactive Architecture, Flowchart, Sequence, Component, Deployment, and ERD visualizations.`,
        },
        {
            sectionNo: 9,
            slug: 'database-design',
            title: 'Database Design',
            summary: 'Relational schema design, indexing plan, and database selection rationale.',
            content: `## Database Design

### Selected Engine: ${db.recommended}
${db.whyItWins}

### Key Tables & Entities
- **Users, Sessions, RefreshTokens:** Secure identity, RBAC, TOTP 2FA secrets (encrypted), and revocable device sessions.
- **Projects & RequirementSets:** Core workspace ownership, 10-stage workflow state, and structured JSON requirements.
- **Blueprints, Sections & Versions:** 17 editable sections with immutable version snapshots.
- **ArchitectureSessions & Messages:** Conversational history with persisted reasoning traces.
- **ADRs, Diagrams, Analyses, DeveloperPackages:** Normalized engineering artifacts.
- **AuditLogs, PromptLogs & ActivityLogs:** Observability and compliance trails.

### Recommended Indexes
${perf.indexes.map((i) => `- \`${i.table}(${i.columns.join(', ')})\` [${i.type}] — ${i.reason}`).join('\n')}`,
        },
        {
            sectionNo: 10,
            slug: 'api-design',
            title: 'API Design',
            summary: 'RESTful OpenAPI 3.1 conventions, auth headers, pagination, and SSE streaming.',
            content: `## API Design

### Conventions
- Base prefix: \`/api/v1\`
- Auth: \`Authorization: Bearer <accessToken>\` (15m TTL) + rotating refresh cookie/token
- Validation: Zod schemas on every body and parameter
- Error shape: \`{ "error": { "code": "...", "message": "...", "details": ... } }\`
- Interactive documentation available at \`/api/docs\` (Swagger UI)

### Key Endpoints
- \`POST /auth/register\`, \`POST /auth/login\`, \`POST /auth/2fa/verify-login\`, \`POST /auth/refresh\`
- \`POST /auth/2fa/setup\`, \`POST /auth/2fa/verify-setup\`, \`POST /auth/2fa/disable\`
- \`GET/POST /projects\`, \`GET/PATCH/DELETE /projects/:id\`
- \`POST /projects/:id/generate\`, \`PATCH /projects/:id/sections/:sectionNo\`
- \`POST /sessions/:id/stream\` (Server-Sent Events streaming)
- \`GET /projects/:id/export/:format\` (markdown | pdf | docx | json | zip)
- \`GET /admin/overview\` (ADMIN role only)`,
        },
        {
            sectionNo: 11,
            slug: 'security',
            title: 'Security',
            summary: 'Defense-in-depth security controls, OWASP Top 10 mitigations, and 2FA.',
            content: `## Security Architecture (Score: ${sec.overallScore}/100)

- **Authentication & 2FA:** ${sec.authentication}
- **Authorization:** ${sec.authorization}
- **Encryption:** ${sec.encryption}
- **Rate Limiting:** ${sec.rateLimiting}
- **Input Validation:** ${sec.validation}
- **Session Management:** ${sec.sessions}

### Priority Recommendations
${sec.recommendations.map((r) => `- ${r}`).join('\n')}`,
        },
        {
            sectionNo: 12,
            slug: 'performance',
            title: 'Performance',
            summary: 'Latency budgets, caching layers, queue offloading, and scaling plan.',
            content: `## Performance Engineering

- **Target Latency:** P50 \`${perf.estimatedLatencyP50Ms}ms\` · P95 \`${perf.estimatedLatencyP95Ms}ms\` · P99 \`${perf.estimatedLatencyP99Ms}ms\`
- **Target Throughput:** \`${perf.targetThroughputRps} req/sec\` baseline

### Caching Layers
${perf.cachingStrategy.map((c) => `- **${c.layer}** (${c.technology}, TTL: ${c.ttl}): ${c.purpose}`).join('\n')}

### Horizontal Scaling Path
${perf.horizontalScaling.map((s) => `- ${s}`).join('\n')}`,
        },
        {
            sectionNo: 13,
            slug: 'infrastructure',
            title: 'Infrastructure',
            summary: 'Compute, database, cache, storage, and monthly cost estimates.',
            content: `## Infrastructure & Cost Profile

- **Environment Strategy:** ${reqs.deployment.environments.join(' → ')}
- **Regions:** ${reqs.deployment.regions.join(', ')}
- **Estimated Cost (${costs.tier} Tier):** **$${costs.monthlyTotal}/mo** (**$${costs.annualTotal}/yr**)

| Category | Monthly | Annual |
|----------|---------|--------|
${costs.breakdown.map((b) => `| ${b.category} | $${b.monthly} | $${b.annual} |`).join('\n')}`,
        },
        {
            sectionNo: 14,
            slug: 'deployment',
            title: 'Deployment',
            summary: 'Dockerized deployment workflow, CI/CD gates, and zero-downtime rollout.',
            content: `## Deployment Strategy

- Multi-stage **Dockerfiles** produce minimal non-root production images for Client (Nginx), Backend API, and Worker.
- **docker-compose.yml** orchestrates PostgreSQL 16, Redis 7, Backend, Worker, and Client locally or on single-VM cloud deployments.
- **GitHub Actions CI/CD** runs typechecks, unit/API tests, builds, and container verification on every push.
- **Probes:** \`/health\` (liveness) and \`/ready\` (readiness) integrate directly with orchestrator load balancers.`,
        },
        {
            sectionNo: 15,
            slug: 'testing',
            title: 'Testing',
            summary: 'Unit, integration, API, E2E, security, and performance test pyramid.',
            content: `## Testing & Quality Assurance

- **Unit Tests (Vitest):** Business rules, TOTP/crypto utilities, validators, and AI reasoning engines.
- **Integration & API Tests (Vitest + Supertest):** Full auth + 2FA lifecycle, token rotation, RBAC, CRUD, exports, and error envelopes.
- **Frontend Tests (Vitest + Testing Library):** Component states, navigation, forms, and accessibility.
- **End-to-End Tests (Playwright):** Critical user journeys across landing, login, dashboard, workspace, and exports.
- **Performance & Security:** Periodic k6 load tests and OWASP dependency audits in CI.`,
        },
        {
            sectionNo: 16,
            slug: 'maintenance',
            title: 'Maintenance',
            summary: 'Operational runbooks, monitoring, backup strategy, and SLA hygiene.',
            content: `## Maintenance & Operations

- **Structured Logging:** Winston JSON logs with request correlation, error stacks, and audit events.
- **Backups:** Automated daily PostgreSQL snapshots with point-in-time recovery (PITR); quarterly restore drills.
- **Key Rotation:** Scheduled rotation for JWT signing secrets, encryption keys, and external AI keys.
- **Dependency Hygiene:** Automated security patches with CI verification prior to merging.
- **Incident Response:** Defined escalation path with rollback procedures and post-incident ADRs.`,
        },
        {
            sectionNo: 17,
            slug: 'future-improvements',
            title: 'Future Improvements',
            summary: 'Post-v1 roadmap ideas ranked by strategic leverage.',
            content: `## Future Improvements & Roadmap

1. **WebAuthn / Passkeys:** Add hardware-key and biometric MFA alongside TOTP 2FA.
2. **Real-Time Collaborative Editing:** Multi-cursor section editing and inline architecture comments via WebSockets/CRDTs.
3. **SSO / SAML 2.0:** Enterprise identity provider integration (Okta, Azure AD, Google Workspace).
4. **Repository Scaffolding Integration:** Push generated Developer Packages directly to GitHub/GitLab repositories as starter PRs.
5. **Vector Knowledge Base (pgvector):** Ground AI recommendations on historical company ADRs and internal standards.
6. **Live Cost Telemetry:** Compare projected infrastructure estimates against actual AWS/GCP/Vercel billing APIs.`,
        },
    ];
}
function buildArchitectChatReply(input, trace) {
    const lastUser = [...input.messages].reverse().find((m) => m.role === 'user')?.content || '';
    const lower = lastUser.toLowerCase();
    const projectName = input.projectContext?.name || 'your platform';
    if (input.mode === 'continue') {
        return `### Continuing Architectural Deep Dive — ${projectName}

Moving from high-level design into concrete **implementation sequencing**:

1. **Data Contracts First:** Lock Prisma models and Zod DTOs before building UI forms so frontend and backend stay strictly aligned.
2. **Security Baseline Early:** Ship JWT rotation, TOTP 2FA, and RBAC ownership middleware in Sprint 1 rather than bolting them on before launch.
3. **Async Boundary:** Wrap heavy operations (PDF/DOCX/ZIP exports, multi-step AI generation) behind the BullMQ queue immediately so HTTP threads remain fast under concurrency.
4. **Validation Gates:** Add a CI check verifying \`typecheck\`, unit tests, and production builds on every pull request.

**Next recommended question:** Would you like me to stress-test the **database schema**, review the **OWASP security posture**, or model **100k-user scaling costs**?`;
    }
    if (/database|postgres|mongo|mysql|sqlite|supabase|firestore|schema|sql/.test(lower)) {
        return `### Database Architecture Recommendation for ${projectName}

After evaluating **PostgreSQL, MySQL, MongoDB, SQLite, Supabase, and Firestore**:

| Database | Fit | Strengths | Key Limitation |
|----------|-----|-----------|----------------|
| **PostgreSQL 16** (Recommended) | **96/100** | ACID, JSONB, GIN indexes, pgvector ready | Needs PgBouncer pooling at high concurrency |
| Supabase | 88/100 | Managed Postgres + rapid MVP tooling | Avoid tight client SDK coupling |
| MySQL 8 | 84/100 | Fast simple reads, ubiquitous | Less expressive JSONB & indexing |
| MongoDB | 72/100 | Flexible documents, easy sharding | Expensive cross-entity joins |
| Firestore | 69/100 | Serverless realtime sync | Unpredictable read-billing at scale |
| SQLite | 62/100 | Zero ops, ultra-fast local reads | Single-writer contention for SaaS |

**Why PostgreSQL wins:** ${projectName}'s entities (users, sessions, permissions, audit logs, workspace records) are strongly relational with occasional semi-structured payloads — exactly where **PostgreSQL + JSONB** excels. Add **Redis 7** alongside it for caching, rate limiting, and BullMQ queues.

**Confidence Score:** \`${trace[10]?.score ?? 90}/100\``;
    }
    if (/security|auth|2fa|owasp|token|jwt|encrypt|hack|vuln/.test(lower)) {
        return `### Security Architecture Review for ${projectName}

I recommend a **defense-in-depth** posture built on these non-negotiable layers:

1. **Identity & 2FA:** Hash passwords with \`bcrypt\` (cost ≥ 10), issue short-lived JWT access tokens (**15 min**), rotate opaque hashed refresh tokens (**7d / 30d**), and support **RFC 6238 TOTP 2FA** with 8 single-use hashed recovery codes.
2. **Encryption at Rest:** Encrypt TOTP secrets and user-provided AI API keys with **AES-256-GCM** using a dedicated key from your secret manager.
3. **Authorization (Preventing IDOR):** Enforce RBAC middleware (\`USER\`, \`ADMIN\`) *and* verify resource ownership inside every service method.
4. **Edge & Input Hardening:** Helmet security headers, strict CORS allowlist, Zod validation on every body/param, parameterized Prisma queries, and tighter rate limits on auth/2FA routes.
5. **Auditability:** Persist structured security events (\`login\`, \`2fa_enabled\`, \`session_revoked\`, \`export\`) to an append-only AuditLog table.

**Tradeoff note:** Refresh rotation + TOTP adds ~15 lines of state management, but eliminates permanent-token blast radius and unlocks enterprise buyer trust.

**Confidence Score:** \`${trace[10]?.score ?? 91}/100\``;
    }
    if (/cost|price|budget|hosting|money|cheap|expensive/.test(lower)) {
        return `### Infrastructure Cost Model for ${projectName}

| Component | Startup (0–5k users) | Growth (5k–100k users) |
|-----------|---------------------|------------------------|
| API + Worker Containers | $45/mo | $240/mo |
| Managed PostgreSQL | $35/mo | $180/mo |
| Managed Redis 7 | $15/mo | $60/mo |
| AI Provider (budgeted) | $40/mo | $150/mo |
| Storage, CDN & WAF | $30/mo | $87/mo |
| Monitoring & Logs | $29/mo | $65/mo |
| **Monthly Total** | **~$194/mo** | **~$782/mo** |

**Key Cost Levers:**
- Keep the AI Provider Abstraction active so simple drafts route to low-cost models (Gemini Flash / GPT-4o-mini) or the offline engine.
- Cache dashboard aggregates in Redis to delay upgrading PostgreSQL tiers.
- Set 7-day lifecycle expiration on generated export ZIP archives.

**Confidence Score:** \`${trace[10]?.score ?? 88}/100\``;
    }
    if (/scale|performance|latency|cache|queue|redis|traffic|million/.test(lower)) {
        return `### Performance & Scalability Plan for ${projectName}

**Latency Budget:** P50 \`65ms\` · P95 \`185ms\` · P99 \`340ms\`

- **1k Users:** Single API + Worker container, entry PostgreSQL + Redis. No complexity needed.
- **100k Users:** 2–4 stateless API replicas behind Nginx/load balancer, PgBouncer pooling, PostgreSQL read replica for analytics, Redis-backed rate limiting.
- **1M+ Users:** Partition audit/event logs by month, push public read views to CDN edge cache, and autoscale BullMQ export/AI worker pools independently.

**Highest-leverage optimizations right now:**
1. Add composite B-Tree indexes matching your primary list/filter queries.
2. Offload PDF/DOCX/ZIP generation and AI pipelines to background queues.
3. Code-split Monaco Editor, Mermaid, and Recharts on the frontend.

**Confidence Score:** \`${trace[10]?.score ?? 89}/100\``;
    }
    return `### Architectural Assessment — ${projectName}

Based on your question (*"${lastUser.slice(0, 140)}${lastUser.length > 140 ? '…' : ''}"*), here is my structured recommendation:

1. **Recommended Pattern:** Stay with a **Modular Monolith + Dedicated Worker** using **React 19 + TypeScript + Express + Prisma + PostgreSQL 16 + Redis/BullMQ**.
2. **Justification:** Shared TypeScript across frontend/backend eliminates context switching, speeds up Zod contract validation, and supports native SSE streaming for AI interactions without microservice overhead.
3. **Key Tradeoff:** You trade independent per-service deployment for dramatically faster MVP delivery, atomic database transactions, and simpler debugging.
4. **Security Must-Haves:** Enforce JWT rotation, **TOTP 2FA**, AES-256-GCM encrypted secrets, strict RBAC, and rate limiting from day one.
5. **Actionable Next Step:** Generate or refresh the **17-section Blueprint**, inspect the **ADRs & Mermaid Diagrams**, and review the **Risk Matrix** before kicking off Sprint 1.

*Ask me specifically about **database comparisons**, **security/2FA hardening**, **cost projections**, or **100k-user scaling** for a deeper breakdown.*

**Confidence Score:** \`${trace[10]?.score ?? 90}/100\``;
}
export const offlineRuleEngine = {
    type: 'OFFLINE',
    displayName: 'Offline Architect Engine',
    defaultModel: 'architect-rule-engine-v2',
    async generateChatResponse(input) {
        const lastUser = [...input.messages].reverse().find((m) => m.role === 'user')?.content || '';
        const reasoningTrace = buildOfflineReasoningTrace(lastUser, input.projectContext);
        const content = buildArchitectChatReply(input, reasoningTrace);
        return {
            content,
            reasoningTrace,
            model: 'architect-rule-engine-v2',
            tokensIn: Math.max(20, Math.ceil(lastUser.length / 4)),
            tokensOut: Math.ceil(content.length / 4),
        };
    },
    async streamChatResponse(input, cfg, onChunk) {
        const full = await this.generateChatResponse(input, cfg);
        const parts = full.content.match(/(\s+|\S+)/g) || [full.content];
        for (let i = 0; i < parts.length; i += 4) {
            if (input.signal?.aborted)
                break;
            onChunk(parts.slice(i, i + 4).join(''));
            await new Promise((r) => setTimeout(r, 10));
        }
        return full;
    },
    async generateBlueprint(project) {
        const sig = detectSignals(project.ideaPrompt, project.domain);
        const reasoningTrace = buildOfflineReasoningTrace(project.ideaPrompt, project);
        const confidenceScore = reasoningTrace[10]?.score ?? 90;
        const requirements = buildRequirements(project, sig);
        const analysis = buildAnalysis(project, sig);
        const sections = build17Sections(project, requirements, analysis, sig);
        const adrs = buildAdrs(project);
        const diagrams = buildDiagrams(project);
        const developerPackage = generateDeveloperPackage(project, analysis.techStackJson.recommendedFrontend, analysis.techStackJson.recommendedBackend, analysis.databaseJson.recommended, sig.compliance, requirements.timeline.targetWeeks);
        return {
            confidenceScore,
            reasoningTrace,
            requirements,
            requirementsSummary: `Extracted ${requirements.functionalRequirements.length} functional requirements, ${requirements.roles.length} roles, ${requirements.nonFunctionalRequirements.length} NFR targets, and ${sig.compliance.join(', ')} compliance obligations for ${project.name}.`,
            sections,
            analysis,
            adrs,
            diagrams,
            developerPackage,
        };
    },
    async testConnection() {
        return {
            ok: true,
            latencyMs: 2,
            message: 'Offline Architect Engine is ready (local deterministic reasoning).',
            model: 'architect-rule-engine-v2',
        };
    },
};
//# sourceMappingURL=offlineRuleEngine.js.map