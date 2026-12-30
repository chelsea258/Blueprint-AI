import type { DeveloperPackageRecord } from '../models/types.js';
import type { ProjectContext } from './types.js';

export function slugifyProject(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'project';
}

export function generateDeveloperPackage(
  project: ProjectContext,
  recommendedFrontend: string,
  recommendedBackend: string,
  recommendedDb: string,
  compliance: string[],
  timelineWeeks: number,
): Omit<DeveloperPackageRecord, 'id' | 'projectId' | 'createdAt' | 'updatedAt'> {
  const slug = slugifyProject(project.name);
  const sprintCount = Math.max(3, Math.min(8, Math.ceil(timelineWeeks / 2)));

  const folderStructure = `${slug}/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Lint, typecheck, test, build & container scan
├── client/
│   ├── src/
│   │   ├── components/            # Reusable UI primitives & design tokens
│   │   ├── features/              # Domain feature modules
│   │   ├── hooks/                 # Custom React hooks
│   │   ├── layouts/               # Shell & route layouts
│   │   ├── pages/                 # Route-level views
│   │   ├── services/              # Typed API client layer
│   │   ├── store/                 # Client UI/auth state (Zustand)
│   │   └── utils/                 # Formatting & validation helpers
│   ├── Dockerfile
│   └── package.json
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # ${recommendedDb} schema & migrations
│   │   └── seed.ts                # Deterministic seed data
│   ├── src/
│   │   ├── controllers/           # Thin HTTP request handlers
│   │   ├── services/              # Core domain & business logic
│   │   ├── routes/                # Express versioned routers (/api/v1)
│   │   ├── middleware/            # Auth, RBAC, 2FA, rate limit, Zod validation
│   │   ├── lib/                   # Logger, crypto, Redis, queue, Prisma
│   │   ├── jobs/                  # BullMQ background workers
│   │   ├── tests/                 # Unit, integration & API specs
│   │   ├── app.ts
│   │   └── server.ts
│   ├── Dockerfile
│   └── package.json
├── e2e/                           # Playwright end-to-end specs
├── docker-compose.yml             # App, API, Worker, ${recommendedDb}, Redis
├── .env.example
└── README.md`;

  const apiContracts = `openapi: 3.1.0
info:
  title: ${project.name} API
  version: 1.0.0
  description: Auto-generated API contract for ${project.name} (${project.domain})
servers:
  - url: https://api.${slug}.app/api/v1
    description: Production
  - url: http://localhost:4000/api/v1
    description: Local Development
paths:
  /auth/register:
    post:
      summary: Register a new user account
      responses:
        "201": { description: Account created }
        "409": { description: Email already registered }
  /auth/login:
    post:
      summary: Authenticate user (returns JWT or 2FA challenge)
      responses:
        "200": { description: Tokens or 2FA required }
        "401": { description: Invalid credentials }
  /auth/2fa/verify-login:
    post:
      summary: Complete login with TOTP code or backup code
      responses:
        "200": { description: Authenticated session }
  /auth/refresh:
    post:
      summary: Rotate refresh token and issue new access token
      responses:
        "200": { description: Rotated token pair }
  /${slug}s:
    get:
      summary: List ${project.name} core resources (paginated & filtered)
      security: [{ bearerAuth: [] }]
      responses:
        "200": { description: Paginated resource list }
    post:
      summary: Create a new core resource
      security: [{ bearerAuth: [] }]
      responses:
        "201": { description: Created }
  /${slug}s/{id}:
    get:
      summary: Retrieve single resource by UUID
      security: [{ bearerAuth: [] }]
      responses:
        "200": { description: Resource detail }
        "404": { description: Not found }
    patch:
      summary: Partially update resource
      security: [{ bearerAuth: [] }]
      responses:
        "200": { description: Updated }
    delete:
      summary: Soft-delete or archive resource
      security: [{ bearerAuth: [] }]
      responses:
        "204": { description: Deleted }
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT`;

  const databaseSchema = `// Prisma Schema for ${project.name} (${recommendedDb})
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "${recommendedDb.toLowerCase().includes('mysql') ? 'mysql' : 'postgresql'}"
  url      = env("DATABASE_URL")
}

enum Role {
  USER
  MANAGER
  ADMIN
}

model User {
  id                 String    @id @default(uuid())
  email              String    @unique
  name               String
  passwordHash       String
  role               Role      @default(USER)
  emailVerified      Boolean   @default(false)
  twoFactorEnabled   Boolean   @default(false)
  twoFactorSecretEnc String?
  createdAt          DateTime  @default(now())
  updatedAt          DateTime  @updatedAt

  sessions           Session[]
  auditLogs          AuditLog[]
  records            WorkspaceRecord[]

  @@index([email])
}

model Session {
  id               String   @id @default(uuid())
  userId           String
  refreshTokenHash String   @unique
  ipAddress        String?
  userAgent        String?
  isRevoked        Boolean  @default(false)
  expiresAt        DateTime
  createdAt        DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId, isRevoked])
}

model WorkspaceRecord {
  id          String   @id @default(uuid())
  ownerId     String
  title       String
  status      String   @default("active")
  payload     Json
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  owner User @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  @@index([ownerId, status])
  @@index([createdAt])
}

model AuditLog {
  id        String   @id @default(uuid())
  userId    String?
  action    String
  resource  String
  ipAddress String?
  metadata  Json     @default("{}")
  createdAt DateTime @default(now())

  user User? @relation(fields: [userId], references: [id], onDelete: SetNull)
  @@index([createdAt])
}`;

  const envVariables = `# ${project.name} Environment Variables
NODE_ENV=development
PORT=4000
CLIENT_ORIGIN=http://localhost:5173

# Database (${recommendedDb})
DATABASE_URL=postgresql://app:secret@localhost:5432/${slug}?schema=public

# Redis Cache & Background Jobs
REDIS_URL=redis://localhost:6379

# Authentication & Encryption (replace with 32+ byte random secrets in production)
JWT_ACCESS_SECRET=replace-with-strong-random-secret-key-min-32-chars
JWT_REFRESH_SECRET=replace-with-different-strong-random-secret-min-32-chars
ENCRYPTION_KEY=replace-with-64-hex-character-aes-256-key

# Observability
LOG_LEVEL=info
SENTRY_DSN=

# Compliance Targets: ${compliance.join(', ') || 'Baseline OWASP'}`;

  const readme = `# ${project.name}

> ${project.description}

**Domain:** ${project.domain}  
**Stack:** ${recommendedFrontend} · ${recommendedBackend} · ${recommendedDb} · Redis · Docker

## Quick Start

\`\`\`bash
cp .env.example .env
docker compose up -d postgres redis
npm install
npm run prisma:migrate
npm run prisma:seed
npm run dev
\`\`\`

## Architecture Highlights

- **Security:** JWT access + rotating refresh tokens, TOTP 2FA, RBAC, Helmet, Zod validation, rate limiting.
- **Reliability:** Idempotent APIs, Redis-backed BullMQ background jobs, structured Winston logging.
- **Observability:** Health (\`/health\`) and readiness (\`/ready\`) probes with latency tracking.`;

  const setupGuide = `## Developer Setup Guide

1. **Prerequisites**
   - Node.js 22 LTS & npm 10+
   - Docker Desktop (for local ${recommendedDb} + Redis)
   - Git 2.40+

2. **Bootstrap Workspace**
   \`\`\`bash
   git clone <repo-url> ${slug}
   cd ${slug}
   cp .env.example .env
   \`\`\`

3. **Start Backing Services**
   \`\`\`bash
   docker compose up -d postgres redis
   \`\`\`

4. **Install & Migrate**
   \`\`\`bash
   npm --prefix backend install
   npm --prefix client install
   npm --prefix backend run prisma:generate
   npm --prefix backend run prisma:migrate
   npm --prefix backend run prisma:seed
   \`\`\`

5. **Run Locally**
   \`\`\`bash
   npm run dev
   \`\`\`
   - Client: \`http://localhost:5173\`
   - API: \`http://localhost:4000/api/v1\`
   - Swagger Docs: \`http://localhost:4000/api/docs\``;

  const devPlan = `## Engineering Development Plan (${timelineWeeks} Weeks)

1. **Phase 1 — Foundation (Weeks 1–2):** Repository setup, CI/CD, database migrations, authentication, RBAC, and TOTP 2FA.
2. **Phase 2 — Core Domain (Weeks 3–${Math.max(4, Math.floor(timelineWeeks * 0.55))}):** Core ${project.domain} workflows, API contracts, UI shell, optimistic updates, and caching.
3. **Phase 3 — Hardening & Scale (Weeks ${Math.max(5, Math.floor(timelineWeeks * 0.55) + 1)}–${Math.max(6, timelineWeeks - 2)}):** Background workers, observability dashboards, rate limiting, security audit, and performance tuning.
4. **Phase 4 — Release & Launch (Final 2 Weeks):** Staging verification, E2E test sweep, load testing, runbooks, and blue/green production rollout.`;

  const sprintBreakdown: DeveloperPackageRecord['sprintBreakdown'] = Array.from(
    { length: sprintCount },
    (_, idx) => {
      const n = idx + 1;
      if (n === 1) {
        return {
          sprint: n,
          title: 'Platform Foundation & Auth/2FA',
          duration: '2 weeks',
          goals: ['Monorepo, Docker & CI pipeline', 'Database schema & initial migrations', 'JWT auth, refresh rotation & TOTP 2FA'],
          deliverables: ['CI passing on main', 'Seeded local database', 'Auth & 2FA integration tests'],
        };
      }
      if (n === 2) {
        return {
          sprint: n,
          title: `Core ${project.domain} Workflows`,
          duration: '2 weeks',
          goals: ['CRUD API endpoints with Zod validation', 'Primary dashboard & workspace views', 'Role-based permissions & audit logging'],
          deliverables: ['OpenAPI documented endpoints', 'Responsive UI shell', 'Happy-path E2E test'],
        };
      }
      if (n === sprintCount) {
        return {
          sprint: n,
          title: 'Hardening, Load Testing & Launch',
          duration: '2 weeks',
          goals: ['OWASP Top 10 review & pen-test fixes', 'k6 load test & query index tuning', 'Production rollout, backups & alerting'],
          deliverables: ['Production release checklist signed off', 'Monitoring dashboards live', 'Team handoff runbook'],
        };
      }
      return {
        sprint: n,
        title: n === 3 ? 'Async Jobs, Notifications & Integrations' : 'Analytics, Polish & Enterprise Readiness',
        duration: '2 weeks',
        goals: [
          n === 3 ? 'Redis + BullMQ background workers' : 'Admin usage metrics & export engine',
          n === 3 ? 'Real-time notifications & webhooks' : 'Dark mode, keyboard shortcuts & accessibility',
          'Automated test coverage expansion',
        ],
        deliverables: ['Worker health metrics', 'Export pipeline verified', 'WCAG AA checks green'],
      };
    },
  );

  const testingPlan = `## Testing Strategy

| Layer | Tooling | Target Coverage | Focus |
|-------|---------|-----------------|-------|
| Unit | Vitest | ≥ 80% on services | Domain rules, crypto/TOTP, validators, cost/risk calculators |
| Integration | Vitest + Supertest | All critical API routes | Auth, 2FA login, RBAC enforcement, pagination, error codes |
| E2E | Playwright | Top 8 user journeys | Register → 2FA setup → Create resource → Export → Logout |
| Security | npm audit + OWASP ZAP | Zero critical/high | Injection, auth bypass, CORS, headers, rate limits |
| Performance | k6 | P95 < 250ms | Steady-state API traffic and burst concurrency |`;

  const deploymentGuide = `## Production Deployment Guide

1. **Infrastructure Provisioning**
   - Deploy containerized API & Worker services on managed container runtime (Fly.io, Render, ECS, or Cloud Run).
   - Provision managed ${recommendedDb} with automated daily backups and point-in-time recovery (PITR).
   - Provision managed Redis for session rate limiting, caching, and BullMQ queues.

2. **Secrets & TLS**
   - Store \`JWT_ACCESS_SECRET\`, \`JWT_REFRESH_SECRET\`, and \`ENCRYPTION_KEY\` in platform secret manager.
   - Enforce HTTPS everywhere with HSTS and \`COOKIE_SECURE=true\`.

3. **Zero-Downtime Rollout**
   - Run \`npx prisma migrate deploy\` as a pre-deploy release command.
   - Verify \`/ready\` probe returns \`200 OK\` before shifting traffic.`;

  const cicdGuide = `## CI/CD Pipeline Guide

- **Pull Request Gates:** Typecheck, unit/integration tests, production build, and dependency audit.
- **Main Branch:** Build immutable Docker images tagged with commit SHA, push to container registry, run Prisma migrations, and deploy to staging.
- **Production:** Manual approval or semantic tag (\`v*\`) promotes verified image to production with automatic rollback on failed health checks.`;

  const handoffDoc = `## Developer Handoff Brief

**Project:** ${project.name}  
**Architecture Owner:** Blueprint AI Solution Architect Engine  
**Primary Risk to Monitor:** Data modeling drift & premature microservice splitting — keep the modular monolith boundary clean until throughput demands service extraction.

### Day-1 Checklist for Incoming Engineers
- [ ] Run \`docker compose up\` and verify \`/health\` returns \`200\`
- [ ] Review ADRs in the Blueprint workspace before modifying core architecture
- [ ] Enable 2FA on staging and production admin accounts
- [ ] Confirm CI checks run cleanly on a test branch`;

  const technicalDocs = `## Technical Documentation Index

- **System Context:** ${project.description}
- **Frontend Architecture:** ${recommendedFrontend} with feature-sliced folders, TanStack Query caching, and Zustand for client session/UI state.
- **Backend Architecture:** ${recommendedBackend} modular monolith with strict Controller → Service → Repository boundaries.
- **Data Persistence:** ${recommendedDb} managed via Prisma ORM with UUID primary keys and composite query indexes.
- **Security Posture:** Short-lived JWT access tokens (15m), rotating refresh tokens (7d/30d), RFC 6238 TOTP 2FA with hashed backup codes, AES-256-GCM encryption at rest.`;

  return {
    folderStructure,
    apiContracts,
    databaseSchema,
    envVariables,
    readme,
    setupGuide,
    devPlan,
    sprintBreakdown,
    testingPlan,
    deploymentGuide,
    cicdGuide,
    handoffDoc,
    technicalDocs,
  };
}
