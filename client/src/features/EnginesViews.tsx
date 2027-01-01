import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  DollarSign,
  Download,
  FileCode2,
  Layers,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { MermaidDiagram } from '@/components/MermaidDiagram';
import { useUiStore } from '@/store/uiStore';
import { formatBytes } from '@/utils/cn';
import type { AdrItem, BlueprintWorkspaceData, DiagramItem } from '@/types';

function SourcePreview({ language, value }: { language: string; value: string }) {
  const theme = useUiStore((state) => state.theme);
  return (
    <Editor
      height="100%"
      language={language}
      value={value}
      theme={theme === 'dark' ? 'vs-dark' : 'vs'}
      loading={
        <pre tabIndex={0} className="w-full h-full overflow-auto p-5 bg-canvas text-ink text-sm">
          {value}
        </pre>
      }
      options={{ readOnly: true, minimap: { enabled: false }, fontSize: 14, wordWrap: 'on' }}
    />
  );
}

const PIE_COLORS = ['rgb(var(--accent))', '#818CF8', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#64748B'];

export function RequirementsView({ requirements }: { requirements: any }) {
  const [showJson, setShowJson] = useState(false);
  if (!requirements?.structuredJson) {
    return <Card className="p-8 text-center text-sm text-muted">Generate the blueprint to extract structured requirements.</Card>;
  }
  const r = requirements.structuredJson;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Structured Requirements</h2>
          <p className="text-xs text-muted">{requirements.summary}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setShowJson((v) => !v)}>
          <FileCode2 className="w-3.5 h-3.5" /> {showJson ? 'Visual View' : 'Raw JSON'}
        </Button>
      </div>

      {showJson ? (
        <Card className="overflow-hidden h-[520px]">
          <SourcePreview language="json" value={JSON.stringify(r, null, 2)} />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-ink">Functional Requirements</h3>
            <div className="space-y-2.5">
              {(r.functionalRequirements || []).map((f: any) => (
                <div key={f.id} className="p-3 rounded-xl bg-canvas border border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">{f.id} · {f.title}</span>
                    <Badge tone={f.priority === 'P0' ? 'primary' : 'neutral'}>{f.priority}</Badge>
                  </div>
                  <p className="text-xs text-muted mt-1">{f.description}</p>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-5">
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-ink">User Roles & Permissions</h3>
              {(r.roles || []).map((role: any) => (
                <div key={role.name} className="p-3 rounded-xl bg-canvas border border-border">
                  <p className="text-xs font-semibold text-ink">{role.name}</p>
                  <p className="text-[11.5px] text-muted">{role.description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(role.permissions || []).map((perm: string) => (
                      <Badge key={perm}>{perm}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </Card>

            <Card className="p-5 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-muted">Compliance</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {(r.compliance || []).map((c: string) => <Badge key={c} tone="success">{c}</Badge>)}
                </div>
              </div>
              <div>
                <p className="text-muted">Budget Tier</p>
                <p className="font-semibold text-ink mt-1">{r.budget?.monthlyRange}</p>
              </div>
              <div>
                <p className="text-muted">Timeline</p>
                <p className="font-semibold text-ink mt-1">MVP {r.timeline?.mvpWeeks}w · Full {r.timeline?.targetWeeks}w</p>
              </div>
              <div>
                <p className="text-muted">Environments</p>
                <p className="font-semibold text-ink mt-1">{(r.deployment?.environments || []).join(' → ')}</p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

export function TechStackView({ techStack }: { techStack: any }) {
  if (!techStack) return null;
  const chartData = (techStack.options || []).map((o: any) => ({
    name: o.name,
    fit: o.fitScore,
    velocity: o.developerVelocity,
    scale: o.scalability,
  }));

  return (
    <div className="space-y-5">
      <Card className="p-6 border-primary/30 bg-primary-soft/30">
        <Badge tone="primary">Recommended Stack</Badge>
        <h2 className="text-lg font-bold text-ink mt-2">
          {techStack.recommendedFrontend} + {techStack.recommendedBackend}
        </h2>
        <p className="text-sm text-muted mt-1.5 leading-relaxed">{techStack.whyItWins}</p>
      </Card>

      <Card className="p-6">
        <h3 className="text-sm font-semibold text-ink mb-4">10-Framework Comparison (Fit Score)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(107,114,128,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip />
              <Bar dataKey="fit" name="Fit Score" fill="rgb(var(--accent))" radius={[6, 6, 0, 0]} />
              <Bar dataKey="velocity" name="Velocity" fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        {(techStack.options || []).map((opt: any) => (
          <Card key={opt.name} className={`p-5 ${opt.recommended ? 'ring-1 ring-primary border-primary/40' : ''}`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-ink">{opt.name}</h4>
                <p className="text-[11px] text-muted">{opt.layer}</p>
              </div>
              <Badge tone={opt.recommended ? 'success' : 'neutral'}>
                {opt.recommended ? `Winner · ${opt.fitScore}` : `Fit ${opt.fitScore}`}
              </Badge>
            </div>
            <p className="text-xs text-muted mt-2 leading-relaxed">{opt.justification}</p>
            <div className="grid grid-cols-2 gap-3 mt-3 text-[11px]">
              <div>
                <p className="font-semibold text-emerald-600 dark:text-emerald-400">Pros</p>
                <ul className="list-disc pl-3.5 text-muted space-y-0.5 mt-1">
                  {opt.pros.map((p: string) => <li key={p}>{p}</li>)}
                </ul>
              </div>
              <div>
                <p className="font-semibold text-amber-600 dark:text-amber-400">Cons</p>
                <ul className="list-disc pl-3.5 text-muted space-y-0.5 mt-1">
                  {opt.cons.map((c: string) => <li key={c}>{c}</li>)}
                </ul>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DatabaseView({ database }: { database: any }) {
  if (!database) return null;
  return (
    <div className="space-y-5">
      <Card className="p-6 border-primary/30 bg-primary-soft/30">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-primary" />
          <Badge tone="primary">Recommended Database</Badge>
        </div>
        <h2 className="text-lg font-bold text-ink mt-2">{database.recommended}</h2>
        <p className="text-sm text-muted mt-1.5 leading-relaxed">{database.whyItWins}</p>
      </Card>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {(database.options || []).map((db: any) => (
          <Card key={db.name} className={`p-5 flex flex-col justify-between ${db.recommended ? 'ring-1 ring-primary border-primary/40' : ''}`}>
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">{db.name}</h3>
                <Badge tone={db.recommended ? 'success' : 'neutral'}>{db.fitScore}/100</Badge>
              </div>
              <p className="text-[11px] text-muted">{db.type} · Complexity: {db.complexity}</p>
              <p className="text-xs text-muted mt-2">{db.justification}</p>
              <div className="mt-3 text-[11px] space-y-1.5">
                <p><strong className="text-ink">Scaling:</strong> <span className="text-muted">{db.scaling}</span></p>
                <p><strong className="text-ink">Cost:</strong> <span className="text-muted">{db.cost}</span></p>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-border text-[11px]">
              <p className="font-semibold text-emerald-600 dark:text-emerald-400">Pros: <span className="font-normal text-muted">{db.pros.join(' · ')}</span></p>
              <p className="font-semibold text-amber-600 dark:text-amber-400 mt-1">Cons: <span className="font-normal text-muted">{db.cons.join(' · ')}</span></p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SecurityView({ security }: { security: any }) {
  if (!security) return null;
  return (
    <div className="space-y-5">
      <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h2 className="text-lg font-bold text-ink">Security Audit & OWASP Top 10</h2>
          </div>
          <p className="text-xs text-muted mt-1">{security.authentication}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-ink">{security.overallScore}/100</p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{security.overallScore === 0 ? 'Controls awaiting verification' : 'Defense-in-Depth'}</p>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
        {[
          { label: 'Authorization', text: security.authorization },
          { label: 'Encryption', text: security.encryption },
          { label: 'Rate Limiting', text: security.rateLimiting },
          { label: 'Validation', text: security.validation },
          { label: 'Secrets Management', text: security.secrets },
          { label: 'Session Management', text: security.sessions },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="font-semibold text-ink mb-1">{item.label}</p>
            <p className="text-muted leading-relaxed">{item.text}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4 sm:p-6 overflow-x-auto">
        <h3 className="text-sm font-semibold text-ink mb-3">OWASP Top 10 Coverage Matrix</h3>
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-border text-muted">
              <th className="pb-2 font-medium">ID</th>
              <th className="pb-2 font-medium">Risk</th>
              <th className="pb-2 font-medium">Severity</th>
              <th className="pb-2 font-medium">Mitigation</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(security.owaspTop10 || []).map((row: any) => (
              <tr key={row.id}>
                <td className="py-2.5 font-mono text-primary">{row.id}</td>
                <td className="py-2.5 font-medium text-ink">{row.risk}</td>
                <td className="py-2.5">
                  <Badge tone={row.severity === 'High' ? 'danger' : 'warning'}>{row.severity}</Badge>
                </td>
                <td className="py-2.5 text-muted">{row.mitigation}</td>
                <td className="py-2.5">
                  <Badge tone={row.status === 'Covered' ? 'success' : 'neutral'}>{row.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function PerformanceAndRisksView({ performance, risks }: { performance: any; risks: any[] }) {
  return (
    <div className="space-y-5">
      {performance && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <p className="text-xs text-muted">Est. P50 Latency</p>
              <p className="text-2xl font-bold text-ink mt-1">{performance.estimatedLatencyP50Ms}ms</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs text-muted">Est. P95 Latency</p>
              <p className="text-2xl font-bold text-ink mt-1">{performance.estimatedLatencyP95Ms}ms</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs text-muted">Est. P99 Latency</p>
              <p className="text-2xl font-bold text-ink mt-1">{performance.estimatedLatencyP99Ms}ms</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs text-muted">Target Throughput</p>
              <p className="text-2xl font-bold text-ink mt-1">{performance.targetThroughputRps} rps</p>
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-ink mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" /> Caching & Queue Architecture
              </h3>
              <div className="space-y-2.5 text-xs">
                {(performance.cachingStrategy || []).map((c: any) => (
                  <div key={c.layer} className="p-3 rounded-xl bg-canvas border border-border">
                    <div className="flex justify-between font-semibold text-ink">
                      <span>{c.layer} · {c.technology}</span>
                      <span className="text-primary">{c.ttl}</span>
                    </div>
                    <p className="text-muted mt-1">{c.purpose}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-ink mb-3">Recommended Database Indexes</h3>
              <div className="space-y-2.5 text-xs">
                {(performance.indexes || []).map((idx: any) => (
                  <div key={`${idx.table}-${idx.columns.join('-')}`} className="p-3 rounded-xl bg-canvas border border-border">
                    <div className="flex justify-between">
                      <span className="font-mono font-semibold text-ink">{idx.table}({idx.columns.join(', ')})</span>
                      <Badge>{idx.type}</Badge>
                    </div>
                    <p className="text-muted mt-1">{idx.reason}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      <Card className="p-4 sm:p-6 overflow-x-auto">
        <h3 className="text-sm font-semibold text-ink mb-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" /> Risk Register & Mitigations
        </h3>
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-border text-muted">
              <th className="pb-2 font-medium">ID</th>
              <th className="pb-2 font-medium">Category</th>
              <th className="pb-2 font-medium">Risk</th>
              <th className="pb-2 font-medium">Likelihood</th>
              <th className="pb-2 font-medium">Impact</th>
              <th className="pb-2 font-medium">Mitigation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(risks || []).map((r) => (
              <tr key={r.id}>
                <td className="py-3 font-mono text-primary">{r.id}</td>
                <td className="py-3"><Badge>{r.category}</Badge></td>
                <td className="py-3 font-medium text-ink">{r.title}</td>
                <td className="py-3 text-muted">{r.likelihood}</td>
                <td className="py-3"><Badge tone={r.impact === 'High' ? 'danger' : 'warning'}>{r.impact}</Badge></td>
                <td className="py-3 text-muted max-w-xs">{r.mitigation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function CostsView({ costs }: { costs: any }) {
  const [scaleMultiplier, setScaleMultiplier] = useState(1);
  if (!costs) return null;

  const adjustedMonthly = Math.round(costs.monthlyTotal * scaleMultiplier);
  const adjustedAnnual = adjustedMonthly * 12;
  const chartData = (costs.breakdown || []).map((b: any) => ({
    name: b.category.split(' (')[0],
    value: Math.round(b.monthly * scaleMultiplier),
  }));

  return (
    <div className="space-y-5">
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="p-6">
          <p className="text-xs text-muted flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" /> Monthly Estimate</p>
          <p className="text-3xl font-bold text-ink mt-1">${adjustedMonthly.toLocaleString()}</p>
          <p className="text-[11px] text-muted mt-1">{costs.tier} baseline × {scaleMultiplier}x scale</p>
        </Card>
        <Card className="p-6">
          <p className="text-xs text-muted">Annual Projection</p>
          <p className="text-3xl font-bold text-ink mt-1">${adjustedAnnual.toLocaleString()}</p>
          <p className="text-[11px] text-muted mt-1">USD estimate before reserved discounts</p>
        </Card>
        <Card className="p-6 flex flex-col justify-center">
          <label className="text-xs font-medium text-ink mb-2">Traffic Scale Factor: {scaleMultiplier}x</label>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={scaleMultiplier}
            onChange={(e) => setScaleMultiplier(Number(e.target.value))}
            className="accent-primary"
          />
          <p className="text-[11px] text-muted mt-1.5">Slide to model growth hosting costs</p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 p-6">
          <h3 className="text-sm font-semibold text-ink mb-3">Cost Allocation</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={2}>
                  {chartData.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => `$${val}/mo`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="lg:col-span-7 p-4 sm:p-6 overflow-x-auto">
          <h3 className="text-sm font-semibold text-ink mb-3">Line-Item Breakdown</h3>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="pb-2 font-medium">Category</th>
                <th className="pb-2 font-medium">Monthly</th>
                <th className="pb-2 font-medium">Annual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(costs.breakdown || []).map((b: any) => (
                <tr key={b.category}>
                  <td className="py-2.5">
                    <p className="font-medium text-ink">{b.category}</p>
                    <p className="text-[11px] text-muted">{b.notes}</p>
                  </td>
                  <td className="py-2.5 font-mono text-ink">${Math.round(b.monthly * scaleMultiplier)}</td>
                  <td className="py-2.5 font-mono text-muted">${Math.round(b.annual * scaleMultiplier)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

export function AdrsView({ adrs }: { adrs: AdrItem[] }) {
  return (
    <div className="space-y-4">
      {adrs.map((adr) => (
        <Card key={adr.id} className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Badge tone="primary">{adr.adrCode}</Badge>
              <h3 className="text-base font-semibold text-ink">{adr.title}</h3>
            </div>
            <Badge tone="success">{adr.status}</Badge>
          </div>
          <p className="text-xs text-muted leading-relaxed"><strong className="text-ink">Context:</strong> {adr.context}</p>
          <p className="text-xs text-muted leading-relaxed"><strong className="text-ink">Decision:</strong> {adr.decision}</p>
          <div className="grid sm:grid-cols-3 gap-3 pt-1">
            {adr.options.map((opt) => (
              <div
                key={opt.name}
                className={`p-3 rounded-xl border text-xs ${
                  opt.selected ? 'border-primary/40 bg-primary-soft/40' : 'border-border bg-canvas'
                }`}
              >
                <p className="font-semibold text-ink">{opt.name} {opt.selected && '✓'}</p>
                <p className="text-muted mt-0.5">{opt.summary}</p>
              </div>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-border text-xs">
            <div>
              <p className="font-semibold text-emerald-600 dark:text-emerald-400">Positive Consequences</p>
              <ul className="list-disc pl-4 text-muted mt-1 space-y-0.5">
                {adr.consequences.positive.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-amber-600 dark:text-amber-400">Tradeoffs / Negative</p>
              <ul className="list-disc pl-4 text-muted mt-1 space-y-0.5">
                {adr.consequences.negative.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function DiagramsView({
  diagrams,
  onSaveDiagram,
}: {
  diagrams: DiagramItem[];
  onSaveDiagram: (id: string, code: string) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string>(diagrams[0]?.id || '');
  const [showEditor, setShowEditor] = useState(false);
  const [draftCode, setDraftCode] = useState('');
  const { addToast } = useUiStore();

  const active = diagrams.find((d) => d.id === selectedId) || diagrams[0];
  if (!active) return null;

  const openEditor = () => {
    setDraftCode(active.mermaidCode);
    setShowEditor((v) => !v);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {diagrams.map((d) => (
          <button
            key={d.id}
            onClick={() => {
              setSelectedId(d.id);
              setShowEditor(false);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors border ${
              d.id === active.id
                ? 'bg-primary-soft text-primary border-primary/30'
                : 'bg-surface text-muted border-border hover:text-ink'
            }`}
          >
            {d.title}
          </button>
        ))}
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-ink">{active.title}</h3>
            <p className="text-xs text-muted">{active.description}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={openEditor}>
            <FileCode2 className="w-3.5 h-3.5" /> {showEditor ? 'Hide Mermaid Source' : 'Edit Mermaid'}
          </Button>
        </div>

        <MermaidDiagram code={showEditor ? draftCode : active.mermaidCode} title={active.title} />

        {showEditor && (
          <div className="space-y-2.5">
            <div className="h-64 rounded-xl overflow-hidden border border-border">
              <Editor
                height="100%"
                language="markdown"
                value={draftCode}
                theme="vs-dark"
                onChange={(val) => setDraftCode(val || '')}
                options={{ minimap: { enabled: false }, fontSize: 12.5 }}
              />
            </div>
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="primary"
                onClick={async () => {
                  await onSaveDiagram(active.id, draftCode);
                  addToast({ type: 'success', title: 'Diagram updated' });
                }}
              >
                Save Diagram
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export function ReviewView({ review }: { review: any }) {
  if (!review) return null;
  return (
    <div className="space-y-5">
      <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <Badge tone="primary">Architecture Review Critique</Badge>
          <h2 className="text-lg font-bold text-ink mt-2">Grade {review.grade} ({review.overallScore}/100)</h2>
          <p className="text-sm text-muted mt-1 leading-relaxed">{review.summary}</p>
        </div>
        <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center text-2xl font-bold">
          {review.grade}
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-5">
        <Card className="p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">Key Strengths</h3>
          {(review.strengths || []).map((s: string) => (
            <p key={s} className="text-xs text-muted flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> {s}
            </p>
          ))}
        </Card>

        <Card className="p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">Weaknesses & Suggestions</h3>
          {(review.weaknesses || []).map((w: any) => (
            <div key={w.area} className="p-3 rounded-xl bg-canvas border border-border text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-ink">{w.area}</span>
                <Badge tone={w.severity === 'High' ? 'danger' : 'warning'}>{w.severity}</Badge>
              </div>
              <p className="text-muted mt-1">{w.detail}</p>
              <p className="text-primary mt-1 font-medium">→ {w.suggestion}</p>
            </div>
          ))}
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-sm font-semibold text-ink mb-3">Scalability Prediction</h3>
        <div className="grid md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-canvas border border-border">
            <p className="font-semibold text-ink">1,000 Users</p>
            <p className="text-muted mt-1">{review.scalabilityPrediction?.users1k}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-canvas border border-border">
            <p className="font-semibold text-ink">100,000 Users</p>
            <p className="text-muted mt-1">{review.scalabilityPrediction?.users100k}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-canvas border border-border">
            <p className="font-semibold text-ink">1,000,000+ Users</p>
            <p className="text-muted mt-1">{review.scalabilityPrediction?.users1m}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function DeveloperPackageView({ pkg }: { pkg: any }) {
  const files = pkg
    ? [
        { key: 'folderStructure', label: 'Folder Structure', lang: 'plaintext', value: pkg.folderStructure },
        { key: 'apiContracts', label: 'API Contracts (OpenAPI)', lang: pkg.databaseSql ? 'json' : 'yaml', value: pkg.apiContracts },
        ...(pkg.databaseSql ? [
          { key: 'databaseSql', label: 'schema.sql', lang: 'sql', value: pkg.databaseSql },
          { key: 'compose', label: 'compose.yaml', lang: 'yaml', value: pkg.compose },
          { key: 'pipeline', label: 'CI workflow', lang: 'yaml', value: pkg.pipeline },
          { key: 'tasks', label: 'Task breakdown', lang: 'markdown', value: pkg.tasks },
        ] : []),
        { key: 'databaseSchema', label: 'Database Schema', lang: 'plaintext', value: pkg.databaseSchema },
        { key: 'envVariables', label: '.env.example', lang: 'shell', value: pkg.envVariables },
        { key: 'readme', label: 'README.md', lang: 'markdown', value: pkg.readme },
        { key: 'setupGuide', label: 'Setup Guide', lang: 'markdown', value: pkg.setupGuide },
        { key: 'devPlan', label: 'Development Plan', lang: 'markdown', value: pkg.devPlan },
        { key: 'testingPlan', label: 'Testing Plan', lang: 'markdown', value: pkg.testingPlan },
        { key: 'deploymentGuide', label: 'Deployment Guide', lang: 'markdown', value: pkg.deploymentGuide },
        { key: 'cicdGuide', label: 'CI/CD Guide', lang: 'markdown', value: pkg.cicdGuide },
        { key: 'handoffDoc', label: 'Developer Handoff', lang: 'markdown', value: pkg.handoffDoc },
        { key: 'technicalDocs', label: 'Technical Docs', lang: 'markdown', value: pkg.technicalDocs },
        { key: 'sprints', label: 'Sprint Breakdown', lang: 'json', value: JSON.stringify(pkg.sprintBreakdown, null, 2) },
      ]
    : [];
  const [activeKey, setActiveKey] = useState(files[0]?.key || '');
  const active = files.find((f) => f.key === activeKey) || files[0];
  if (!pkg || !active) return null;

  return (
    <div className="grid lg:grid-cols-12 gap-5">
      <Card className="lg:col-span-3 p-3 space-y-1 max-h-48 lg:max-h-[600px] overflow-y-auto">
        {files.map((f) => (
          <button
            key={f.key}
            aria-pressed={active.key === f.key}
            onClick={() => setActiveKey(f.key)}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              f.key === active.key ? 'bg-primary-soft text-primary' : 'text-muted hover:text-ink hover:bg-subtle'
            }`}
          >
            {f.label}
          </button>
        ))}
      </Card>
      <Card className="lg:col-span-9 overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <span className="text-xs font-semibold text-ink inline-flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-primary" /> {active.label}
          </span>
          <Badge>{active.lang}</Badge>
        </div>
        {active.lang === 'markdown' ? (
          <div className="p-6 bp-prose max-h-[550px] overflow-y-auto">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{active.value}</ReactMarkdown>
          </div>
        ) : (
          <div className="h-[550px]">
            <SourcePreview language={active.lang} value={active.value} />
          </div>
        )}
      </Card>
    </div>
  );
}

export function ExportsView({
  workspace,
  downloadingFormat,
  onDownload,
}: {
  workspace: BlueprintWorkspaceData;
  downloadingFormat: string | null;
  onDownload: (format: string) => void;
}) {
  const formats = [
    { key: 'zip', label: 'Complete ZIP Bundle', desc: 'Includes Markdown, PDF, OpenAPI YAML, database schema, Mermaid .mmd diagrams, ADRs, sprints & handoff docs.' },
    { key: 'pdf', label: 'PDF Executive Report', desc: 'Investor- and stakeholder-ready formatted PDF document with cover banner, metrics & all sections.' },
    { key: 'docx', label: 'DOCX Word Document', desc: 'Editable Microsoft Word document for enterprise review teams and university/academic submissions.' },
    { key: 'markdown', label: 'Markdown (.md)', desc: 'Clean single-file Markdown ready to commit directly into GitHub/Notion/Obsidian.' },
    { key: 'json', label: 'Structured JSON', desc: 'Complete machine-readable blueprint bundle for CI automation or custom integrations.' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {formats.map((fmt) => (
          <Card key={fmt.key} className="p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-ink">{fmt.label}</h3>
              <p className="text-xs text-muted mt-1.5 leading-relaxed">{fmt.desc}</p>
            </div>
            <Button
              variant={fmt.key === 'zip' ? 'dark' : 'secondary'}
              className="mt-5 w-full"
              loading={downloadingFormat === fmt.key}
              onClick={() => onDownload(fmt.key)}
            >
              <Download className="w-4 h-4" /> Download {fmt.key.toUpperCase()}
            </Button>
          </Card>
        ))}
      </div>

      <Card className="p-4 sm:p-6 overflow-x-auto">
        <h3 className="text-sm font-semibold text-ink mb-3">Export History</h3>
        {workspace.exportJobs.length === 0 ? (
          <p className="text-xs text-muted">No exports generated yet for this blueprint.</p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="pb-2 font-medium">File</th>
                <th className="pb-2 font-medium">Format</th>
                <th className="pb-2 font-medium">Size</th>
                <th className="pb-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {workspace.exportJobs.map((j) => (
                <tr key={j.id}>
                  <td className="py-2.5 font-mono text-ink">{j.fileName}</td>
                  <td className="py-2.5"><Badge>{j.format}</Badge></td>
                  <td className="py-2.5 text-muted">{formatBytes(j.fileSize)}</td>
                  <td className="py-2.5"><Badge tone="success">{j.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
