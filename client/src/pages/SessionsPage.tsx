import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  Layers,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  FastForward,
} from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge, Button, Card, EmptyState, Textarea } from '@/components/ui';
import { API_BASE, apiRequest } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import type { AIProviderType, ReasoningStep, SessionMessage, SessionSummary } from '@/types';

import { useProviderChoice } from '@/hooks/useProviderChoice';

function ReasoningTraceDrawer({ trace }: { trace: ReasoningStep[] }) {
  const [open, setOpen] = useState(false);
  const score = trace[trace.length - 1]?.score;
  return (
    <div className="mb-3 rounded-xl border border-border bg-canvas/70 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-muted hover:text-ink transition-colors"
      >
        <span className="inline-flex items-center gap-1.5">
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          Internal Reasoning Pipeline ({trace.length} steps)
        </span>
        {score && <Badge tone="primary">Confidence {score}/100</Badge>}
      </button>
      {open && (
        <div className="px-4 pb-3 pt-1 border-t border-border space-y-2 text-[11.5px]">
          {trace.map((step) => (
            <div key={step.step} className="flex items-start gap-2.5">
              <span className="font-mono text-primary font-semibold w-5 shrink-0">
                {String(step.step).padStart(2, '0')}
              </span>
              <div>
                <p className="font-semibold text-ink">{step.name}</p>
                <p className="text-muted">{step.summary}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface GenerationProgress {
  confidence: number;
  checks: {label:string;complete:boolean}[];
  current: string;
  completed: string[];
  projectId?: string;
  issues?: number;
}

function ArchitectureProgress({ progress }: { progress: GenerationProgress }) {
  return (
    <Card className="p-4 text-sm space-y-3 max-w-2xl">
      <div className="flex justify-between font-semibold">
        Architecture confidence <span>{progress.confidence}%</span>
      </div>
      <progress className="block w-full h-2 accent-primary" aria-label="Architecture confidence" max={100} value={progress.confidence}/>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
        {progress.checks.map(check => (
          <li key={check.label}>{check.label} {check.complete ? '✓ Complete' : '· Assumption'}</li>
        ))}
      </ul>
      <p role="status" className="font-semibold">
        {progress.projectId ? 'Architecture ready for review' : 'Generating architecture… ' + progress.current}
      </p>
      <ul className="grid grid-cols-2 gap-2 text-xs">
        {progress.completed.map(name => <li key={name}>✓ {name}</li>)}
      </ul>
      {progress.projectId && (
        <div className="flex flex-wrap gap-3 text-primary font-medium">
          <Link to={'/projects/'+progress.projectId+'?tab=sections'}>Open architecture</Link>
          <Link to={'/projects/'+progress.projectId+'?tab=review'}>{progress.issues} review findings</Link>
          <Link to={'/projects/'+progress.projectId+'?tab=devpackage'}>Developer package</Link>
        </div>
      )}
    </Card>
  );
}

export function SessionsPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { accessToken, user } = useAuthStore();
  const { addToast } = useUiStore();

  const [input, setInput] = useState('');
  const [generation, setGeneration] = useState<GenerationProgress>();
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: listData } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => apiRequest<{ sessions: SessionSummary[] }>('/sessions'),
  });

  const activeId = sessionId || listData?.sessions?.[0]?.id;

  const { data: detailData } = useQuery({
    queryKey: ['session', activeId],
    queryFn: () =>
      apiRequest<{ session: any; messages: SessionMessage[]; project: { id: string; name: string } | null }>(
        `/sessions/${activeId}`,
      ),
    enabled: Boolean(activeId),
  });

  useEffect(() => {
    setGeneration(undefined);
    return () => abortRef.current?.abort();
  }, [activeId]);

  const { provider, setProvider, options, unavailable } = useProviderChoice(activeId, detailData?.session.providerUsed);
  const progress = generation ?? detailData?.session?.contextJson?.generation;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [detailData?.messages?.length, streamingText, progress]);

  const createMut = useMutation({
    mutationFn: () =>
      apiRequest<{ session: { id: string } }>('/sessions', {
        method: 'POST',
        body: JSON.stringify({ title: 'Architecture Consultation', provider }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      navigate(`/sessions/${res.session.id}`);
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiRequest(`/sessions/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      if (activeId === sessionId) navigate('/sessions');
    },
  });

  const editMut = useMutation({
    mutationFn: ({ messageId, content }: { messageId: string; content: string }) =>
      apiRequest(`/sessions/${activeId}/messages/${messageId}`, {
        method: 'PATCH',
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => {
      setEditingMsgId(null);
      qc.invalidateQueries({ queryKey: ['session', activeId] });
      addToast({ type: 'success', title: 'Message updated' });
    },
  });

  const runStreamTurn = async (
    text: string,
    mode: 'standard' | 'continue' | 'regenerate' = 'standard',
    targetMessageId?: string,
  ) => {
    if (!activeId || streaming) return;
    setGeneration(undefined);
    setStreaming(true);
    setStreamingText('');
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`${API_BASE}/sessions/${activeId}/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ content: text, mode, targetMessageId, provider }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        throw new Error('Streaming request failed');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const raw of events) {
          const eventLine = raw.split('\n').find((l) => l.startsWith('event: '));
          const dataLine = raw.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          const eventName = eventLine?.slice(7).trim() || 'message';
          const payload = JSON.parse(dataLine.slice(6));
          if (controller.signal.aborted) break;
          if (eventName === 'generation') {
            setGeneration(payload);
            if (payload.projectId) {
              qc.invalidateQueries({queryKey:['projects']});
              qc.invalidateQueries({queryKey:['workspace',payload.projectId]});
            }
          } else if (eventName === 'chunk') {
            setStreamingText((prev) => prev + payload.text);
          } else if (eventName === 'user_message') {
            qc.invalidateQueries({ queryKey: ['session', activeId] });
          } else if (eventName === 'error') {
            addToast({ type: 'error', title: 'Generation error', message: payload.message });
          }
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        addToast({ type: 'error', title: 'Stream interrupted', message: err?.message });
      }
    } finally {
      setGeneration(value => value?.projectId ? value : undefined);
      setStreaming(false);
      setStreamingText('');
      abortRef.current = null;
      qc.invalidateQueries({ queryKey: ['session', activeId] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || streaming) return;
    const text = input.trim();
    setInput('');
    runStreamTurn(text, 'standard');
  };

  const sessions = listData?.sessions || [];
  const messages = detailData?.messages || [];

  return (
    <AppLayout>
      <div className="grid lg:grid-cols-12 gap-5 lg:h-[calc(100vh-140px)] min-h-[600px]">
        {/* Sessions History Sidebar */}
        <Card className="lg:col-span-3 max-lg:max-h-60 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Sessions</h2>
            <Button size="sm" variant="dark" loading={createMut.isPending} onClick={() => createMut.mutate()}>
              <Plus className="w-3.5 h-3.5" /> New
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sessions.length === 0 ? (
              <p className="text-xs text-muted text-center py-8 px-3">Start a session to consult the Solution Architect.</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => navigate(`/sessions/${s.id}`)}
                  className={`group p-3 rounded-xl cursor-pointer transition-colors ${
                    s.id === activeId ? 'bg-primary-soft text-primary' : 'hover:bg-subtle text-ink'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold truncate">{s.title}</p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMut.mutate(s.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-muted hover:text-danger"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[11px] text-muted truncate mt-0.5">
                    {s.projectName ? `${s.projectName} · ` : ''}{s.messageCount} msgs
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Active Conversation */}
        <Card className="lg:col-span-9 max-lg:max-h-[85dvh] flex flex-col overflow-hidden">
          {!activeId ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <EmptyState
                icon={<Layers className="w-5 h-5" />}
                title="Start an Architecture Session"
                description="Discuss tech stacks, database tradeoffs, security & 2FA, cost models, or scalability with Blueprint AI's senior Solution Architect."
                action={<Button onClick={() => createMut.mutate()}><Plus className="w-4 h-4" /> New Session</Button>}
              />
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-sm font-semibold text-ink">{detailData?.session?.title || 'Architecture Session'}</h1>
                  {detailData?.project && (
                    <p className="text-[11px] text-muted">Linked project: {detailData.project.name}</p>
                  )}
                </div>
                <select
                  aria-label="Session AI provider"
                  disabled={streaming}
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as AIProviderType)}
                  className="h-8 px-2.5 text-xs rounded-lg bg-canvas border border-border text-ink"
                >
                  {options.length ? options.map((p) => (
                    <option key={p.type} value={p.type} disabled={!p.isEnabled}>
                      {p.type === 'OFFLINE' ? 'Offline (free)' : p.displayName}{!p.isEnabled && ' (needs setup)'}
                    </option>
                  )) : <option value={provider}>{provider}</option>}
                </select>
              </div>
              {(unavailable || options.some(p => p.defaultModel && !p.hasApiKey)) && (
                <p className="px-5 py-2 text-xs text-muted">{unavailable && 'Your provider needs setup. Offline is selected.'}{' '}
                  <a className="underline" href="/settings?tab=free-ai">Connect an AI provider</a>
                </p>
              )}

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.role === 'USER' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 ${
                        m.role === 'USER'
                          ? 'bg-[#111827] text-white dark:bg-primary dark:text-canvas'
                          : 'bg-canvas border border-border text-ink'
                      }`}
                    >
                      {m.role === 'ASSISTANT' && m.reasoningTrace && m.reasoningTrace.length > 0 && (
                        <ReasoningTraceDrawer trace={m.reasoningTrace} />
                      )}

                      {editingMsgId === m.id ? (
                        <div className="space-y-2 w-64 max-w-full">
                          <Textarea
                            rows={3}
                            value={editingContent}
                            onChange={(e) => setEditingContent(e.target.value)}
                            className="text-ink bg-surface"
                          />
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="secondary" onClick={() => setEditingMsgId(null)}>Cancel</Button>
                            <Button size="sm" variant="primary" onClick={() => editMut.mutate({ messageId: m.id, content: editingContent })}>
                              Save
                            </Button>
                          </div>
                        </div>
                      ) : m.role === 'USER' ? (
                        <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                      ) : (
                        <div className="bp-prose text-sm">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 mt-1 px-1 text-[11px] text-muted">
                      {m.isEdited && <span>Edited</span>}
                      <button
                        onClick={() => {
                          setEditingMsgId(m.id);
                          setEditingContent(m.content);
                        }}
                        className="inline-flex items-center gap-1 hover:text-ink"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      {m.role === 'ASSISTANT' && (
                        <button
                          onClick={() => runStreamTurn('Regenerate response', 'regenerate', m.id)}
                          disabled={streaming}
                          className="inline-flex items-center gap-1 hover:text-ink disabled:opacity-40"
                        >
                          <RefreshCw className="w-3 h-3" /> Regenerate
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {streaming && (
                  <div className="flex flex-col items-start">
                    <div className="max-w-[85%] rounded-2xl px-4 py-3.5 bg-canvas border border-border">
                      <div className="bp-prose text-sm">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {streamingText || '*Thinking through the 11-step architecture pipeline…*'}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                )}
                {progress && <ArchitectureProgress progress={progress} />}
                <div ref={bottomRef} />
              </div>

              {/* Prompt Suggestions + Composer */}
              <div className="p-4 border-t border-border space-y-2.5 bg-surface">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    'Compare PostgreSQL vs MongoDB',
                    'Review security & 2FA posture',
                    'Estimate costs for 50k users',
                    'Plan horizontal scaling to 100k',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      disabled={streaming}
                      onClick={() => runStreamTurn(prompt, 'standard')}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-subtle border border-border text-muted hover:text-ink hover:border-primary/40 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                  {messages.length > 1 && !streaming && (
                    <button
                      onClick={() => runStreamTurn('Continue the analysis in deeper detail.', 'continue')}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-primary-soft text-primary border border-primary/25 inline-flex items-center gap-1"
                    >
                      <FastForward className="w-3 h-3" /> Continue
                    </button>
                  )}
                </div>

                <form onSubmit={handleSend} className="flex items-end gap-2.5">
                  <Textarea
                    rows={2}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                    placeholder="Ask your Solution Architect about tradeoffs, database design, security, scaling, or costs…"
                    className="min-h-[48px] max-h-36 resize-none"
                  />
                  {streaming ? (
                    <Button
                      type="button"
                      variant="danger"
                      className="h-11 px-4"
                      onClick={() => abortRef.current?.abort()}
                    >
                      <Square className="w-4 h-4" /> Stop
                    </Button>
                  ) : (
                    <Button type="submit" variant="dark" className="h-11 px-4" disabled={!input.trim()}>
                      <Send className="w-4 h-4" /> Send
                    </Button>
                  )}
                </form>
              </div>
            </>
          )}
        </Card>
      </div>
    </AppLayout>
  );
}
