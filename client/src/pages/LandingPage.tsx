import { Link } from 'react-router-dom';
import {
  ArrowRight, Calendar, Cloud, Download, FileText, List, Monitor, Network,
  Code2,
  Database,
  FileCode2,
  GitBranch,
  Layers,

  ShieldCheck,


  Workflow,
} from 'lucide-react';
import { MarketingLayout } from '@/layouts/MarketingLayout';
import { Badge, Card } from '@/components/ui';
import { BrandLogo } from '@/components/BrandLogo';

const CAPABILITIES = [
  { icon: Code2, title: 'Engineering blueprints', desc: 'Turn requirements into 17 editable sections with version history.' },
  { icon: Layers, title: 'Architecture decisions', desc: 'Compare costs and trade-offs, then record why you chose a design.' },
  { icon: FileCode2, title: 'Developer packages', desc: 'Export API contracts, Prisma schemas, sprint plans and setup guides.' },
  { icon: Database, title: 'Technology choices', desc: 'Compare frameworks and databases against your project requirements.' },
  { icon: Workflow, title: 'Live diagrams', desc: 'Trace requests, data relationships and deployments in Mermaid.' },
  { icon: ShieldCheck, title: 'Security reviews', desc: 'Check OWASP risks and protect your workspace with two-factor authentication.' },
];

const sections = [
  [FileText, 'Plan'], [List, 'Requirements'], [Database, 'Database design'],
  [Code2, 'API endpoints'], [Network, 'Architecture'], [Calendar, 'Roadmap & sprints'],
  [Cloud, 'Deployment checklist'],
] as const;

const services = [
  [Monitor, 'Web app', 'React'], [Code2, 'API', 'Express'], [Database, 'PostgreSQL', 'Database'],
] as const;

function WorkspacePreview() {
  return (
    <figure aria-label="CampusHub example workspace" className="preview mx-auto mt-10 max-w-6xl rounded-2xl border border-border bg-surface overflow-hidden text-left">
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <BrandLogo size="sm" />
        <span className="rounded-full bg-primary-soft text-primary text-sm font-semibold w-8 h-8 grid place-items-center">J</span>
      </div>
      <div className="flex">
        <div className="hidden md:block w-52 lg:w-56 bg-canvas border-r border-border p-3 space-y-1">
          {sections.map(([Icon, label]) => (
            <div key={label} className={'flex gap-3 items-center px-3 py-2 rounded-lg text-[13px] ' +
              (label === 'Architecture' ? 'bg-primary-soft text-primary font-semibold' : 'text-muted')}>
              <Icon size={16} />{label}
            </div>
          ))}
        </div>
        <div className="flex-1 min-w-0 p-3 sm:p-6">
          <div className="flex justify-between items-center gap-4 mb-4">
            <div className="flex-1 max-w-lg">
              <h2 className="text-2xl font-bold tracking-tight">CampusHub</h2>
              <div className="flex gap-4 items-center mt-1 text-sm text-muted">
                4 of 7 steps complete
                <div className="flex-1 h-2 rounded-full bg-subtle"><div className="h-full w-[57%] rounded-full bg-primary" /></div>
              </div>
            </div>
            <span className="hidden sm:flex items-center gap-2 text-xs text-muted"><Download size={15} /> Export blueprint</span>
          </div>
          <div className="grid lg:grid-cols-[1fr_30%] gap-4">
            <Card className="p-2 min-[375px]:p-4 sm:p-5 flex flex-col justify-between gap-6">
              <div>
                <h3 className="font-semibold text-lg">Architecture</h3>
                <p className="text-sm text-muted">How the application connects to its data</p>
              </div>
              <div className="flex items-center">
                {services.map(([Icon, name, detail], index) => (
                  <div key={name} className="contents">
                    {index > 0 && <ArrowRight size={18} className="text-muted shrink-0 max-[375px]:w-3 mx-0.5 sm:mx-2" />}
                    <div className="flex-1 flex flex-col xl:flex-row justify-center items-center gap-2 bg-primary-soft/50 rounded-xl border border-primary/25 py-4 text-[11px] sm:text-sm">
                      <Icon className="text-primary" />
                      <div className="text-center xl:text-left"><strong>{name}</strong><p className="text-muted">{detail}</p></div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5 bg-canvas flex flex-col justify-center">
              <p className="text-xs font-semibold text-primary">Next step</p>
              <h3 className="mt-2 font-semibold">Define API endpoints</h3>
              <p className="text-sm text-muted mt-1">Specify requests, responses and authentication for each route.</p>
              <Link to="/register" className="action mt-4">Start your plan <ArrowRight size={16} /></Link>
            </Card>
          </div>
        </div>
      </div>
    </figure>
  );
}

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
      <section className="px-4 sm:px-8 pt-12 sm:pt-14 text-center">
        <h1 className="text-[clamp(2rem,4.1vw,3.6rem)] font-bold tracking-[-0.05em] leading-[1.08]">
          Turn software ideas into complete{' '}
          <span className="sm:block text-primary">development blueprints.</span>
        </h1>
        <p className="mx-auto max-w-3xl mt-5 text-muted sm:text-xl leading-relaxed">
          Plan requirements, architecture, databases, APIs, roadmaps and deployment in one intelligent workspace.
        </p>
        <div className="flex flex-wrap gap-4 justify-center mt-7">
          <Link to="/register" className="action sm:text-base sm:px-8 py-3">Start planning free <ArrowRight size={19} /></Link>
          <a href="#how-it-works" className="rounded-xl border border-muted/50 bg-surface/45 hover:bg-surface font-semibold px-7 py-3 text-sm sm:text-base">See how it works</a>
        </div>
        <WorkspacePreview />
      </section>

      <section id="product" className="max-w-7xl mx-auto px-5 sm:px-8 pt-16">
        <h2 className="text-center text-3xl sm:text-4xl font-bold tracking-tight mb-8">Built for software architecture</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAPABILITIES.map((c) => {
            const Icon = c.icon;
            return (
              <Card key={c.title} className="p-5 grid grid-cols-[auto_1fr] gap-x-4 hover:border-primary/35 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center row-span-2">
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
        <Card className="p-4 sm:p-9 welcome">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                From Idea to Production
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-ink mt-2">
                A structured 10-stage engineering workflow
              </h2>
            </div>
            <Link to="/register" className="action">Try the workflow <ArrowRight size={16} /></Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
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
      <section id="templates" className="max-w-7xl mx-auto px-5 sm:px-8 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Templates</p>
            <h2 className="text-3xl font-bold tracking-tight text-ink mt-2">
              Choose a starting point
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
            <Link to="/register" className="rounded-xl px-5 py-3 text-sm font-medium bg-white text-[#111827] hover:bg-gray-100">Create free account</Link>
            <Link to="/login" className="rounded-xl px-5 py-3 text-sm font-medium border border-white/40 hover:bg-white/10">Sign in</Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
