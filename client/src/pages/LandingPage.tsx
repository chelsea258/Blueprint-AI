import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Code2,
  Database,
  FileCode2,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
  Workflow,
} from 'lucide-react';
import { MarketingLayout } from '@/layouts/MarketingLayout';
import { Badge, Button, Card } from '@/components/ui';
import { BrandLogo } from '@/components/BrandLogo';

const CAPABILITIES = [
  {
    icon: Layers,
    title: '17-Section Engineering Blueprints',
    desc: 'From Executive Summary to Database Design, API Contracts, Security, Testing, and Future Improvements — editable with version history.',
  },
  {
    icon: Sparkles,
    title: '11-Step Solution Architect Reasoning',
    desc: 'Every recommendation cites explicit tradeoffs, tech stack comparisons, database rationale, cost models, and a confidence score.',
  },
  {
    icon: Database,
    title: 'Tech Stack & Database Engines',
    desc: 'Benchmark React, Vue, Angular, Next.js, Express, NestJS, Django, Spring Boot, PostgreSQL, MongoDB, Supabase, and more.',
  },
  {
    icon: Workflow,
    title: 'Live Mermaid Diagrams & ADRs',
    desc: 'Auto-generated Architecture, Flowchart, Sequence, ERD, Component, and Deployment diagrams plus structured ADRs.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise Security & TOTP 2FA',
    desc: 'OWASP Top 10 coverage, JWT rotation, device session revocation, AES-256-GCM secret storage, and RFC 6238 two-factor authentication.',
  },
  {
    icon: FileCode2,
    title: 'Developer Package & 5 Exports',
    desc: 'Hand engineers a ready-to-build folder tree, OpenAPI 3.1 contract, Prisma schema, sprint plan, and CI/CD guide as Markdown, PDF, DOCX, JSON, or ZIP.',
  },
];

const STEPS = [
  'Create Project',
  'Requirement Discovery',
  'Project Understanding',
  'Architecture Session',
  'Blueprint Generation',
  'Review & Critique',
  'Approval',
  'Developer Package',
  'Export',
  'Completion',
];

const TEMPLATES = [
  {
    name: 'CampusHub',
    domain: 'Education',
    desc: 'Student engagement, clubs, event RSVPs with QR check-in, and campus analytics.',
    stack: 'React · Express · PostgreSQL',
  },
  {
    name: 'FinLedger',
    domain: 'Fintech',
    desc: 'Automated invoicing, double-entry ledger reconciliation, and SOC 2 audit trails.',
    stack: 'React · Express · PostgreSQL · Redis',
  },
  {
    name: 'MedSync Clinic',
    domain: 'Healthcare',
    desc: 'HIPAA-ready telehealth scheduling, encrypted intake forms, and clinician portal.',
    stack: 'React · Express · PostgreSQL · 2FA',
  },
  {
    name: 'ShipFlow Commerce',
    domain: 'E-Commerce',
    desc: 'Multi-vendor marketplace with inventory sync, checkout, and order tracking.',
    stack: 'React · Express · Redis · BullMQ',
  },
];

export function LandingPage() {
  return (
    <MarketingLayout>
      {/* Hero Section (Inspired by Screenshot 1) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-100 dark:border-indigo-500/25 text-[11px] font-semibold tracking-[0.08em] text-indigo-700 dark:text-indigo-300 uppercase mb-6">
              Your software architect, in your corner
            </span>

            <h1 className="text-[42px] sm:text-[56px] lg:text-[62px] font-bold tracking-[-0.038em] leading-[1.03] text-ink">
              Turn software ideas into complete{' '}
              <span className="text-primary">development blueprints.</span>
            </h1>

            <p className="mt-6 text-[17px] leading-[1.65] text-muted max-w-xl">
              Turn your idea into a clear set of requirements, database design, API endpoints,
              architecture, a feature-led roadmap, sprint plan, test checks, and deployment checklist.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/register">
                <Button variant="dark" size="lg" className="px-6">
                  Start planning free <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="secondary" size="lg" className="px-5">
                  <Activity className="w-4 h-4 text-primary" /> See how it works
                </Button>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Works offline out of the box
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-500" /> TOTP 2FA & encrypted keys
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-emerald-500" /> OpenAPI 3.1 + Docker ready
              </span>
            </div>
          </motion.div>

          {/* Crisp Interactive Dashboard Preview Card (echoing Screenshot 1) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl p-4 sm:p-6 bg-gradient-to-br from-indigo-100/70 via-white to-violet-50/60 dark:from-indigo-500/15 dark:via-[#12151C] dark:to-slate-900 border border-border shadow-elevated">
              <div className="rounded-2xl bg-surface border border-border shadow-soft overflow-hidden">
                {/* Mockup Window Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-canvas/70">
                  <BrandLogo size="sm" />
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  {/* Mockup Mini Sidebar */}
                  <div className="hidden sm:block col-span-4 border-r border-border p-3.5 space-y-1.5 text-[11.5px] bg-canvas/40">
                    {['Plan', 'Requirements', 'Database design', 'API endpoints', 'Architecture', 'Roadmap & sprints', 'Deployment checklist'].map(
                      (label, idx) => (
                        <div
                          key={label}
                          className={`px-2.5 py-1.5 rounded-lg font-medium ${
                            idx === 0
                              ? 'bg-primary-soft text-primary'
                              : 'text-muted'
                          }`}
                        >
                          {label}
                        </div>
                      ),
                    )}
                  </div>

                  {/* Mockup Main Body */}
                  <div className="col-span-12 sm:col-span-8 p-5 space-y-4">
                    <div>
                      <p className="text-[11px] font-medium text-primary">Workspace Preview</p>
                      <h3 className="text-lg font-bold text-ink mt-0.5">Welcome back, Rufaro</h3>
                      <p className="text-xs text-muted">Let’s turn your idea into a build-ready plan.</p>
                    </div>

                    <div className="p-4 rounded-xl border border-border bg-canvas/50">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Project</p>
                          <p className="text-sm font-semibold text-ink">CampusHub</p>
                        </div>
                        <Badge tone="primary">In progress</Badge>
                      </div>
                      <p className="text-[11.5px] text-muted mt-1">
                        A student engagement platform for universities.
                      </p>
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] text-muted mb-1">
                          <span>4 of 7 steps complete</span>
                          <span className="font-semibold text-ink">57%</span>
                        </div>
                        <div className="h-2 rounded-full bg-subtle overflow-hidden">
                          <div className="h-full w-[57%] rounded-full bg-primary" />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface hover:border-primary/40 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                          <Terminal className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-ink">API endpoints</p>
                          <p className="text-[11px] text-muted">Define and document your API.</p>
                        </div>
                      </div>
                      <div className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Product Capabilities */}
      <section id="product" className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
            Not a generic chat clone
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink mt-2">
            Engineered like a principal Solution Architect
          </h2>
          <p className="text-muted mt-3 leading-relaxed">
            Every decision is justified through structured comparison matrices, risk analyses,
            security audits, and production-grade developer packages.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAPABILITIES.map((c) => {
            const Icon = c.icon;
            return (
              <Card key={c.title} className="p-6 hover:border-primary/35 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[15.5px] font-semibold text-ink">{c.title}</h3>
                <p className="text-sm text-muted mt-2 leading-relaxed">{c.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works — 10-Stage Workflow */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <Card className="p-8 sm:p-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                From Idea to Production
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-ink mt-2">
                A structured 10-stage engineering workflow
              </h2>
            </div>
            <Link to="/register">
              <Button variant="secondary">
                Try the workflow <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {STEPS.map((step, i) => (
              <div
                key={step}
                className="p-3.5 rounded-xl bg-canvas border border-border flex flex-col gap-2"
              >
                <span className="text-[11px] font-semibold text-primary">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-xs font-semibold text-ink">{step}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Templates */}
      <section id="templates" className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Templates</p>
            <h2 className="text-3xl font-bold tracking-tight text-ink mt-2">
              Start from production-proven blueprints
            </h2>
          </div>
          <Link to="/register" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
            Browse all templates <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {TEMPLATES.map((t) => (
            <Card key={t.name} className="p-5 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <div>
                <Badge tone="neutral">{t.domain}</Badge>
                <h3 className="text-base font-semibold text-ink mt-3">{t.name}</h3>
                <p className="text-xs text-muted mt-1.5 leading-relaxed">{t.desc}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-border flex items-center justify-between text-[11px] text-muted">
                <span>{t.stack}</span>
                <GitBranch className="w-3.5 h-3.5 text-primary" />
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* About / CTA */}
      <section id="about" className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-8">
        <div className="rounded-3xl bg-[#111827] text-white p-10 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Ready to ship your next architecture?
            </h2>
            <p className="text-gray-300 mt-3 text-sm sm:text-base leading-relaxed">
              Launch with our built-in Offline Architect Engine, or connect OpenAI, Anthropic,
              Google Gemini, Azure OpenAI, Ollama, or LM Studio anytime without changing a single line of code.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register">
              <Button className="bg-white text-[#111827] hover:bg-gray-100" size="lg">
                Create free account <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button
                variant="secondary"
                className="bg-transparent text-white border-white/25 hover:bg-white/10"
                size="lg"
              >
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
