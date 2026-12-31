# Blueprint AI — From Idea to Production.

**Blueprint AI** is a production-ready, full-stack Software Solution Architect SaaS platform that transforms a software idea into a complete, defensible engineering blueprint — complete with 17 editable sections, 11-step internal reasoning, tech stack & database comparisons, OWASP security audits, **RFC 6238 TOTP 2FA**, ADRs, live Mermaid diagrams, a full developer package, and 5 export formats.

---

## Architecture Overview

- **Frontend (`client/`):** React 19, TypeScript, Vite, React Router, TanStack Query, Zustand, Tailwind CSS, Framer Motion, React Hook Form, Zod, Lucide Icons, Monaco Editor, Mermaid v11, React Markdown, Recharts.
- **Backend (`backend/`):** Node.js, Express 5, TypeScript, Prisma ORM (PostgreSQL), Redis + BullMQ workers (with graceful in-process fallback when Redis is absent), JWT + Rotating Refresh Tokens, **TOTP 2FA (QR + hashed backup codes)**, bcrypt, AES-256-GCM secrets encryption, Helmet, Rate Limiting, Compression, Winston Logging, OpenAPI 3.1 Swagger (`/api/docs`).
- **AI Provider Abstraction (`backend/src/providers/`):** OpenAI, Anthropic, Google Gemini, Azure OpenAI, Ollama, LM Studio, and a deterministic **Offline Solution Architect Rule Engine** that works out of the box with zero API keys.

---

## Quick Start (Local Development)

```bash
cp .env.example .env

# Install dependencies
npm --prefix backend install
npm --prefix client install

# Generate Prisma client (PostgreSQL schema)
npm --prefix backend run prisma:generate

# Run both backend (http://localhost:4000) and client (http://localhost:5173)
npm run dev
```

When PostgreSQL / Redis are not running locally, `STORAGE_MODE=auto` seamlessly uses an atomic local transactional JSON store (`backend/data/db.json`) and in-process background job runner — while automatically connecting to PostgreSQL via Prisma ORM and BullMQ via Redis when present.

### Pre-Seeded Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Demo User | `rufaro@blueprintai.dev` | `Demo@Blueprint2026!` |
| Admin | `admin@blueprintai.dev` | `Admin@Blueprint2026!` |

---

## Vercel frontend

Use the repository root or `client` as the Vercel Root Directory. Leave build,
install and output overrides off so the corresponding `vercel.json` applies.
Set `VITE_API_URL` to your deployed HTTPS backend origin before building.
The client appends `/api/v1` automatically. Set `CLIENT_ORIGIN` and
`PUBLIC_APP_URL` on the backend to the exact frontend origin without a trailing slash.

Run Express separately with persistent storage for `backend/data`. Start with
an empty data volume for a new production instance and replace the example
secrets and demo passwords before first startup. Verify the backend at `/health`
and reload `/login` directly on the frontend after deploying.

## Production Deployment (Docker Compose)

```bash
cp .env.example .env
# Update JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ENCRYPTION_KEY, and COOKIE_SECURE=true for HTTPS

docker compose up --build -d
```

Services started:
- **Client (Nginx):** `http://localhost:8080`
- **Backend API:** `http://localhost:4000` (Swagger Docs: `/api/docs`, Probes: `/health`, `/ready`)
- **Worker:** Dedicated BullMQ background worker
- **PostgreSQL 16** (with health check & persistent volume)
- **Redis 7** (AOF persistence & health check)

---

## Security & 2FA

- **Passwords:** Hashed with `bcrypt` (cost 10).
- **Tokens:** 15m JWT access tokens + rotating SHA-256 hashed refresh tokens (7d or 30d Remember Me) with automatic reuse detection & session revocation.
- **Two-Factor Authentication (2FA):** Full RFC 6238 TOTP enrollment with QR code, AES-256-GCM encrypted secret storage at rest, 8 single-use `bcrypt`-hashed backup recovery codes, 2FA login challenge, regenerate codes, and password+code disable flow.
- **Session Management:** View active devices, revoke individual sessions, or **Logout Everywhere**.
- **BYOK AI Keys:** Encrypted with AES-256-GCM at rest and always masked in API responses.
- **RBAC:** Server-side role checks separating `USER` and `ADMIN` routes.

---

## Verification & Testing

```bash
# Typecheck
npm run typecheck

# Backend unit, integration & API tests (Vitest + Supertest)
npm run test:backend

# Frontend component tests (Vitest + Testing Library)
npm run test:client

# Production builds
npm run build

# End-to-end tests (Playwright, with app running)
npm run test:e2e
```

---

## Folder Structure

```text
blueprint-ai/
├── client/src/
│   ├── components/    # BrandLogo, ui primitives, CommandPalette, Toast, MermaidDiagram, ErrorBoundary
│   ├── pages/         # Landing, Auth (+2FA), Dashboard, Projects, Create, Studio, Sessions, Templates, Settings, Admin
│   ├── layouts/       # MarketingLayout, AuthLayout, AppLayout
│   ├── hooks/         # useKeyboardShortcuts
│   ├── services/      # Typed API client with auto token refresh & export downloader
│   ├── store/         # Zustand auth & UI stores
│   ├── features/      # Blueprint engine views (Stack, DB, Security, Perf, Risks, Costs, ADRs, Diagrams, DevPkg, Exports)
│   ├── utils/         # cn, formatters, constants
│   └── styles/        # Tailwind CSS tokens, Inter font, light/dark variables
├── backend/src/
│   ├── controllers/   # Express HTTP controllers
│   ├── services/      # Auth/2FA, Projects, Blueprints, Sessions, Exports, Settings, Admin, Seed
│   ├── routes/        # Versioned REST routers (/api/v1)
│   ├── middleware/    # Auth, RBAC, Zod validation, rate limiter, error handler
│   ├── models/        # Types, Zod schemas, OpenAPI 3.1 spec
│   ├── lib/           # Config, logger, crypto/TOTP, tokens, Prisma, Redis, transactional store, email
│   ├── providers/     # Strategy pattern AI providers + Offline Architect Rule Engine
│   ├── jobs/          # BullMQ queue + in-process fallback
│   ├── events/        # Realtime eventBus
│   ├── exports/       # Markdown, PDF (pdfkit), DOCX (docx), JSON, ZIP (archiver)
│   └── tests/         # Unit, integration & API tests
├── e2e/               # Playwright E2E suite
├── .github/workflows/ # CI/CD pipeline
├── docker-compose.yml # Full production stack
└── .env.example
```
