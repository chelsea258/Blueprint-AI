import { useProviderChoice } from '@/hooks/useProviderChoice';
import { MermaidDiagram } from '@/components/MermaidDiagram';
import { isValidElement, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  History,
  Layers,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge, Button, Card, Skeleton } from '@/components/ui';
import { apiRequest, downloadExportFile } from '@/services/api';
import { useUiStore } from '@/store/uiStore';
import { WORKFLOW_STAGES } from '@/utils/constants';
import { formatRelativeDate, statusBadgeMeta } from '@/utils/cn';
import {
  AdrsView,
  CostsView,
  DatabaseView,
  DeveloperPackageView,
  DiagramsView,
  ExportsView,
  PerformanceAndRisksView,
  RequirementsView,
  ReviewView,
  SecurityView,
  TechStackView,
} from '@/features/EnginesViews';
import type { AIProviderType, BlueprintWorkspaceData } from '@/types';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'requirements', label: 'Requirements' },
  { id: 'sections', label: 'Sections' },
  { id: 'techstack', label: 'Tech Stack' },
  { id: 'database', label: 'Database' },
  { id: 'security', label: 'Security' },
  { id: 'performance', label: 'Perf & Risks' },
  { id: 'costs', label: 'Costs' },
  { id: 'adrs', label: 'ADRs' },
  { id: 'diagrams', label: 'Diagrams' },
  { id: 'review', label: 'Review' },
  { id: 'devpackage', label: 'Dev Package' },
  { id: 'exports', label: 'Exports' },
] as const;

export function BlueprintWorkspacePage() {
  const { projectId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { addToast, theme } = useUiStore();

  const tab = params.get('tab') || 'overview';
  const setTab = (next: string) => setParams({ tab: next });

  const [activeSectionNo, setActiveSectionNo] = useState(1);
  const [editorMode, setEditorMode] = useState<'preview' | 'edit'>('preview');
  const [draftContent, setDraftContent] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const autosaveTimer = useRef<number | null>(null);

  const { data: workspace, isLoading, isError } = useQuery({
    queryKey: ['workspace', projectId],
    queryFn: () => apiRequest<BlueprintWorkspaceData>(`/projects/${projectId}/blueprint`),
    enabled: Boolean(projectId),
  });

  const { provider, setProvider, options, unavailable } = useProviderChoice(projectId, workspace?.blueprint?.providerUsed);
  const activeSection = workspace?.sections.find((s) => s.sectionNo === activeSectionNo) || workspace?.sections[0];

  useEffect(() => {
    if (activeSection) {
      setDraftContent(activeSection.content);
      setSaveState('idle');
    }
  }, [activeSection?.id, activeSection?.version]);

  const regenerateMut = useMutation({
    mutationFn: () => apiRequest<BlueprintWorkspaceData>(`/projects/${projectId}/generate`, {
      method: 'POST', body: JSON.stringify({ provider }),
    }),
    onError: (err) => addToast({ type: 'error', title: err.message }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workspace', projectId] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      addToast({ type: 'success', title: 'Blueprint regenerated' });
    },
  });

  const approveMut = useMutation({
    mutationFn: () =>
      apiRequest(`/projects/${projectId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isApproved: true, currentStage: 'COMPLETION', status: 'COMPLETED', progress: 100 }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workspace', projectId] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      addToast({ type: 'success', title: 'Blueprint approved & marked Complete!' });
    },
  });

  const saveSectionMut = useMutation({
    mutationFn: ({ sectionNo, content }: { sectionNo: number; content: string }) =>
      apiRequest(`/projects/${projectId}/sections/${sectionNo}`, {
        method: 'PATCH',
        body: JSON.stringify({ content, note: `Updated Section ${sectionNo}` }),
      }),
    onSuccess: () => {
      setSaveState('saved');
      qc.invalidateQueries({ queryKey: ['workspace', projectId] });
    },
  });

  const restoreMut = useMutation({
    mutationFn: (versionId: string) =>
      apiRequest(`/projects/${projectId}/versions/${versionId}/restore`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workspace', projectId] });
      addToast({ type: 'success', title: 'Version restored' });
    },
  });

  const startSessionMut = useMutation({
    mutationFn: () =>
      apiRequest<{ session: { id: string } }>('/sessions', {
        method: 'POST',
        body: JSON.stringify({ title: `${workspace?.project.name} Architecture`, projectId, provider }),
      }),
    onSuccess: (res) => navigate(`/sessions/${res.session.id}`),
  });

  const handleDraftChange = (val: string) => {
    setDraftContent(val);
    setSaveState('saving');
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      if (activeSection) {
        saveSectionMut.mutate({ sectionNo: activeSection.sectionNo, content: val });
      }
    }, 1200);
  };

  const handleExport = async (format: string) => {
    if (!projectId) return;
    setDownloadingFormat(format);
    try {
      const res = await downloadExportFile(
        projectId,
        format,
        `${workspace?.project.slug || 'blueprint'}.${format === 'markdown' ? 'md' : format}`,
      );
      qc.invalidateQueries({ queryKey: ['workspace', projectId] });
      addToast({ type: 'success', title: `Downloaded ${res.fileName}` });
    } catch (err) {
      addToast({ type: 'error', title: 'Export failed', message: err instanceof Error ? err.message : undefined });
    } finally {
      setDownloadingFormat(null);
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-5">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  if (isError || !workspace) {
    return (
      <AppLayout>
        <Card className="p-10 text-center space-y-4">
          <p className="text-sm text-danger">Project blueprint could not be loaded.</p>
          <Link to="/dashboard"><Button variant="secondary">Back to Dashboard</Button></Link>
        </Card>
      </AppLayout>
    );
  }

  const p = workspace.project;
  const bp = workspace.blueprint;
  const badge = statusBadgeMeta(p.status);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Studio Header */}
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <Link to="/projects" className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
              <ArrowLeft className="w-3.5 h-3.5" /> All Projects
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">{p.name}</h1>
              <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${badge.className}`}>
                {badge.label}
              </span>
              {bp && <Badge tone="primary">Confidence {bp.confidenceScore}/100</Badge>}
              {bp && <Badge>v{bp.version}</Badge>}
            </div>
            <p className="text-sm text-muted max-w-2xl">{p.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="AI provider for chat and regeneration" value={provider}
              disabled={regenerateMut.isPending || startSessionMut.isPending}
              onChange={e => setProvider(e.target.value as AIProviderType)}
              className="h-8 px-2 rounded-lg text-xs bg-surface border border-border">
              {options.length ? options.map(p => (
                <option key={p.type} value={p.type} disabled={!p.isEnabled}>
                  {p.displayName}{!p.isEnabled ? ' (needs setup)' : ''}
                </option>
              )) : <option value={provider}>{provider}</option>}
            </select>
            {unavailable && <Link className="text-xs text-primary underline" to="/settings?tab=free-ai">Reconnect provider</Link>}
            <Button variant="secondary" size="sm" loading={startSessionMut.isPending} onClick={() => startSessionMut.mutate()}>
              <MessageSquare className="w-3.5 h-3.5" /> Architecture Chat
            </Button>
            <Button variant="secondary" size="sm" loading={regenerateMut.isPending} onClick={() => regenerateMut.mutate()}>
              <RefreshCw className="w-3.5 h-3.5" /> Regenerate
            </Button>
            {!p.isApproved && (
              <Button variant="primary" size="sm" loading={approveMut.isPending} onClick={() => approveMut.mutate()}>
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
              </Button>
            )}
            <Button variant="dark" size="sm" loading={downloadingFormat === 'zip'} onClick={() => handleExport('zip')}>
              <Download className="w-3.5 h-3.5" /> Export ZIP
            </Button>
          </div>
        </div>

        {/* Workspace navigation */}
        <div className="flex items-center gap-1 overflow-x-auto p-2 rounded-xl bg-surface border border-border shadow-soft">
          {TABS.map((t) => (
            <button
              key={t.id}
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-primary-soft text-primary'
                  : 'text-muted hover:text-ink hover:bg-subtle'
              }`}
            >
              {t.id === 'sections' ? workspace.sections.length + ' Sections' : t.label}
            </button>
          ))}
        </div>

        {/* TAB CONTENT */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* 10-Stage Workflow Tracker */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-ink">10-Stage Delivery Workflow</h2>
                <span className="text-xs font-semibold text-primary">{p.progress}% Complete</span>
              </div>
              <div className="h-2 rounded-full bg-subtle overflow-hidden mb-5">
                <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${p.progress}%` }} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 xl:grid-cols-10 gap-2">
                {WORKFLOW_STAGES.map((st, idx) => {
                  const pct = (idx + 1) * 10;
                  const done = p.progress >= pct;
                  return (
                    <div
                      key={st.key}
                      className={`p-2 rounded-lg border text-center text-[10.5px] font-medium ${
                        done
                          ? 'bg-primary-soft text-primary border-primary/25'
                          : 'bg-canvas text-muted border-border'
                      }`}
                    >
                      {st.label}
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Quick Summary Cards */}
            {workspace.analysis && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-5">
                  <p className="text-xs text-muted">Recommended Stack</p>
                  <p className="text-sm font-semibold text-ink mt-1">{workspace.analysis.techStackJson.recommendedFrontend}</p>
                  <p className="text-[11px] text-muted mt-0.5">{workspace.analysis.techStackJson.recommendedBackend}</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs text-muted">Primary Database</p>
                  <p className="text-sm font-semibold text-ink mt-1">{workspace.analysis.databaseJson.recommended}</p>
                  <p className="text-[11px] text-muted mt-0.5">{workspace.analysis.databaseJson.options.find((option: { recommended: boolean }) => option.recommended)?.type}</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs text-muted">Control verification & review</p>
                  <p className="text-sm font-semibold text-ink mt-1">
                    {workspace.analysis.securityJson.overallScore}/100 · Grade {workspace.analysis.reviewJson.grade}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">OWASP Top 10 + TOTP 2FA</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs text-muted">Est. Monthly Cost</p>
                  <p className="text-sm font-semibold text-ink mt-1">${workspace.analysis.costsJson.monthlyTotal}/mo</p>
                  <p className="text-[11px] text-muted mt-0.5">${workspace.analysis.costsJson.annualTotal}/yr ({workspace.analysis.costsJson.tier})</p>
                </Card>
              </div>
            )}

            {/* 11-Step Reasoning Pipeline */}
            {bp && (
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" /> 11-Step Internal AI Reasoning Pipeline
                  </h2>
                  <Badge tone="neutral">Provider: {bp.providerUsed}</Badge>
                </div>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {bp.reasoningTrace.map((step) => (
                    <div key={step.step} className="p-3.5 rounded-xl bg-canvas border border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">
                          {step.step}. {step.name}
                        </span>
                        {step.score && <Badge tone="primary">{step.score}/100</Badge>}
                      </div>
                      <p className="text-[11.5px] text-muted mt-1 leading-relaxed">{step.summary}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {tab === 'requirements' && <RequirementsView requirements={workspace.requirements} />}

        {tab === 'sections' && (
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            <Card className="lg:col-span-3 p-2.5 space-y-0.5 lg:sticky lg:top-24 max-h-48 lg:max-h-[72vh] overflow-y-auto">
              {workspace.sections.map((sec) => (
                <button
                  key={sec.id}
                  aria-pressed={sec.sectionNo === activeSection?.sectionNo}
                  onClick={() => setActiveSectionNo(sec.sectionNo)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 ${
                    sec.sectionNo === activeSection?.sectionNo
                      ? 'bg-primary-soft text-primary'
                      : 'text-muted hover:text-ink hover:bg-subtle'
                  }`}
                >
                  <span className="font-mono text-[10.5px] opacity-70 w-5 shrink-0">
                    {String(sec.sectionNo).padStart(2, '0')}
                  </span>
                  <span className="truncate">{sec.title}</span>
                </button>
              ))}
            </Card>

            <Card className="lg:col-span-9 overflow-hidden">
              {activeSection && (
                <>
                  <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                        Section {activeSection.sectionNo} of {workspace.sections.length} · v{activeSection.version}
                      </p>
                      <h2 className="text-base font-bold text-ink">{activeSection.title}</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {saveState === 'saving' && <span className="text-[11px] text-muted">Autosaving…</span>}
                      {saveState === 'saved' && <span className="text-[11px] text-emerald-600">Saved</span>}
                      <Button size="sm" variant="ghost" onClick={() => setShowHistory((v) => !v)}>
                        <History className="w-3.5 h-3.5" /> History
                      </Button>
                      <Button
                        size="sm"
                        variant={editorMode === 'preview' ? 'secondary' : 'ghost'}
                        onClick={() => setEditorMode('preview')}
                      >
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        variant={editorMode === 'edit' ? 'primary' : 'secondary'}
                        onClick={() => setEditorMode('edit')}
                      >
                        <Layers className="w-3.5 h-3.5" /> Edit
                      </Button>
                      {editorMode === 'edit' && (
                        <Button
                          size="sm"
                          variant="dark"
                          loading={saveSectionMut.isPending}
                          onClick={() => saveSectionMut.mutate({ sectionNo: activeSection.sectionNo, content: draftContent })}
                        >
                          <Save className="w-3.5 h-3.5" /> Save
                        </Button>
                      )}
                    </div>
                  </div>

                  {showHistory && (
                    <div className="px-5 py-3 border-b border-border bg-canvas/70 space-y-2 max-h-48 overflow-y-auto">
                      <p className="text-[11px] font-semibold text-muted uppercase">Version History</p>
                      {workspace.versions
                        .filter((v) => !v.sectionNo || v.sectionNo === activeSection.sectionNo)
                        .slice(0, 8)
                        .map((v) => (
                          <div key={v.id} className="flex items-center justify-between text-xs">
                            <span className="text-ink">
                              v{v.version} · {v.note} <span className="text-muted">({formatRelativeDate(v.createdAt)})</span>
                            </span>
                            {v.snapshot.content && (
                              <button
                                onClick={() => restoreMut.mutate(v.id)}
                                className="inline-flex items-center gap-1 text-primary hover:underline"
                              >
                                <RotateCcw className="w-3 h-3" /> Restore
                              </button>
                            )}
                          </div>
                        ))}
                    </div>
                  )}

                  {editorMode === 'preview' ? (
                    <div className="p-6 sm:p-8 bp-prose min-h-[420px]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                        pre: ({ children }) => {
                          if (isValidElement<{className?: string; children?: string}>(children)
                            && children.props.className === 'language-mermaid') {
                            return <MermaidDiagram code={String(children.props.children)} title={activeSection.title} />;
                          }
                          return <pre>{children}</pre>;
                        },
                      }}>{activeSection.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="h-[560px]">
                      <Editor
                        height="100%"
                        language="markdown"
                        value={draftContent}
                        theme={theme === 'dark' ? 'vs-dark' : 'vs'}
                        onChange={(val) => handleDraftChange(val || '')}
                        options={{
                          minimap: { enabled: false },
                          wordWrap: 'on',
                          fontSize: 13.5,
                          lineNumbers: 'on',
                          padding: { top: 14 },
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </Card>
          </div>
        )}

        {tab === 'techstack' && <TechStackView techStack={workspace.analysis?.techStackJson} />}
        {tab === 'database' && <DatabaseView database={workspace.analysis?.databaseJson} />}
        {tab === 'security' && <SecurityView security={workspace.analysis?.securityJson} />}
        {tab === 'performance' && (
          <PerformanceAndRisksView
            performance={workspace.analysis?.performanceJson}
            risks={workspace.analysis?.risksJson || []}
          />
        )}
        {tab === 'costs' && <CostsView costs={workspace.analysis?.costsJson} />}
        {tab === 'adrs' && <AdrsView adrs={workspace.adrs} />}
        {tab === 'diagrams' && (
          <DiagramsView
            diagrams={workspace.diagrams}
            onSaveDiagram={async (id, mermaidCode) => {
              await apiRequest(`/projects/${projectId}/diagrams/${id}`, {
                method: 'PATCH',
                body: JSON.stringify({ mermaidCode }),
              });
              qc.invalidateQueries({ queryKey: ['workspace', projectId] });
            }}
          />
        )}
        {tab === 'review' && <ReviewView review={workspace.analysis?.reviewJson} />}
        {tab === 'devpackage' && <DeveloperPackageView pkg={workspace.developerPackage} />}
        {tab === 'exports' && (
          <ExportsView
            workspace={workspace}
            downloadingFormat={downloadingFormat}
            onDownload={handleExport}
          />
        )}
      </div>
    </AppLayout>
  );
}
