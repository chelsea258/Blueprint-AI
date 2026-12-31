import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Heart,
  Pin,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge, Button, Card, EmptyState, Skeleton } from '@/components/ui';
import { apiRequest } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { formatRelativeDate, statusBadgeMeta } from '@/utils/cn';
import type { ProjectSummary } from '@/types';

interface ProjectsResponse {
  projects: ProjectSummary[];
  stats: {
    total: number;
    favorites: number;
    pinned: number;
    completed: number;
    inProgress: number;
    avgConfidence: number;
    sessions: number;
    exports: number;
  };
  recentActivity: { id: string; message: string; createdAt: string; projectId: string | null }[];
}

export function DashboardPage() {
  const { user, isNewUser } = useAuthStore();
  const { addToast } = useUiStore();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['projects', 'dashboard'],
    queryFn: () => apiRequest<ProjectsResponse>('/projects'),
  });

  const startSessionMut = useMutation({
    mutationFn: () =>
      apiRequest<{ session: { id: string } }>('/sessions', {
        method: 'POST',
        body: JSON.stringify({ title: 'New Architecture Session' }),
      }),
    onSuccess: (res) => navigate(`/sessions/${res.session.id}`),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiRequest(`/projects/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      addToast({ type: 'info', title: 'Project deleted' });
    },
  });

  const toggleFavMut = useMutation({
    mutationFn: (p: ProjectSummary) =>
      apiRequest(`/projects/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isFavorite: !p.isFavorite }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });

  const togglePinMut = useMutation({
    mutationFn: (p: ProjectSummary) =>
      apiRequest(`/projects/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned: !p.isPinned }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });

  const projects = data?.projects || [];
  const stats = data?.stats;
  const pinnedProjects = projects.filter((p) => p.isPinned);

  return (
    <AppLayout>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-8"
      >
        {/* Header Hero (Inspired directly by Screenshot 2) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted">
              Your Workspace
            </p>
            <h1 className="text-3xl sm:text-[38px] font-bold tracking-[-0.03em] text-ink mt-1">
              {isNewUser ? 'Welcome' : 'Welcome back'}, {user?.name || 'Architect'}
            </h1>
            <p className="text-sm sm:text-[15px] text-muted mt-1.5">
              Pick up where you left off, or turn a new idea into a blueprint.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="lg"
              loading={startSessionMut.isPending}
              onClick={() => startSessionMut.mutate()}
            >
              Start Architecture Session
            </Button>
            <Link to="/create">
              <Button variant="dark" size="lg">
                Create Blueprint
              </Button>
            </Link>
          </div>
        </div>

        {/* Stat Cards (Clean & airy like Screenshot 2) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[132px] rounded-xl" />)
          ) : (
            <>
              <Card className="p-6 flex flex-col justify-between">
                <p className="text-xs font-medium text-muted">Projects</p>
                <p className="text-3xl font-bold text-ink mt-2">{stats?.total ?? 0}</p>
                <p className="text-xs text-muted mt-2">Blueprints in your workspace</p>
              </Card>
              <Card className="p-6 flex flex-col justify-between">
                <p className="text-xs font-medium text-muted">Favorites</p>
                <p className="text-3xl font-bold text-ink mt-2">{stats?.favorites ?? 0}</p>
                <p className="text-xs text-muted mt-2">Plans you want to keep close</p>
              </Card>
              <Card className="p-6 flex flex-col justify-between">
                <p className="text-xs font-medium text-muted">Completed</p>
                <p className="text-3xl font-bold text-ink mt-2">{stats?.completed ?? 0}</p>
                <p className="text-xs text-muted mt-2">Approved & build-ready specs</p>
              </Card>
              <Card className="p-6 flex flex-col justify-between">
                <p className="text-xs font-medium text-muted">Avg. Confidence</p>
                <p className="text-3xl font-bold text-ink mt-2">
                  {stats?.avgConfidence ? `${stats.avgConfidence}%` : '—'}
                </p>
                <p className="text-xs text-muted mt-2">AI architecture score</p>
              </Card>
            </>
          )}
        </div>

        {/* Main Asymmetric Grid (matching Screenshot 2) */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Recent Projects + Activity */}
          <div className="lg:col-span-8 space-y-6">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h2 className="text-sm font-semibold text-ink">Recent Projects</h2>
                <Link
                  to="/projects"
                  className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {isError ? (
                <div className="p-8 text-center">
                  <p className="text-sm text-danger mb-3">Could not load your projects.</p>
                  <Button variant="secondary" size="sm" onClick={() => refetch()}>Retry</Button>
                </div>
              ) : isLoading ? (
                <div className="p-6 space-y-3">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                </div>
              ) : projects.length === 0 ? (
                <div className="p-8">
                  <EmptyState
                    icon={<Sparkles className="w-5 h-5" />}
                    title="No blueprints yet"
                    description="Describe your first software idea to generate 17 engineering sections, diagrams, ADRs, and a developer package."
                    action={
                      <Link to="/create">
                        <Button>Create Blueprint</Button>
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {projects.slice(0, 6).map((p) => {
                    const badge = statusBadgeMeta(p.status);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-canvas/70 transition-colors group"
                      >
                        <Link to={`/projects/${p.id}`} className="flex items-center gap-4 min-w-0 flex-1">
                          <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                            <BookOpen className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-ink truncate group-hover:text-primary transition-colors">
                                {p.name}
                              </p>
                              {p.isPinned && <Pin className="w-3 h-3 text-primary shrink-0" />}
                            </div>
                            <p className="text-xs text-muted mt-0.5 truncate">
                              {p.domain} · Updated {formatRelativeDate(p.updatedAt)} · {p.progress}% complete
                            </p>
                          </div>
                        </Link>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full border ${badge.className}`}>
                            {badge.label}
                          </span>
                          <button
                            onClick={() => togglePinMut.mutate(p)}
                            title={p.isPinned ? 'Unpin' : 'Pin project'}
                            className={`p-1.5 rounded-lg transition-colors ${p.isPinned ? 'text-primary bg-primary-soft' : 'text-muted hover:text-ink hover:bg-subtle'}`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => toggleFavMut.mutate(p)}
                            title={p.isFavorite ? 'Remove favorite' : 'Add favorite'}
                            className={`p-1.5 rounded-lg transition-colors ${p.isFavorite ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/15' : 'text-muted hover:text-ink hover:bg-subtle'}`}
                          >
                            <Heart className="w-3.5 h-3.5" fill={p.isFavorite ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete "${p.name}"?`)) deleteMut.mutate(p.id);
                            }}
                            title="Delete project"
                            className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Recent Activity */}
            <Card className="p-6">
              <h2 className="text-sm font-semibold text-ink mb-4">Recent Activity</h2>
              {(data?.recentActivity || []).length === 0 ? (
                <p className="text-xs text-muted">Activity will appear here as you design blueprints.</p>
              ) : (
                <ul className="space-y-3">
                  {data!.recentActivity.slice(0, 6).map((act) => (
                    <li key={act.id} className="flex items-start justify-between gap-4 text-xs">
                      <span className="flex items-start gap-2.5 text-ink/90">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                        {act.message}
                      </span>
                      <span className="text-muted shrink-0">{formatRelativeDate(act.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Right Promo / Illustration Card (echoing Screenshot 2) */}
          <div className="lg:col-span-4 space-y-5">
            <Card className="p-7 bg-gradient-to-b from-surface to-indigo-50/40 dark:to-indigo-500/5 overflow-hidden">
              <div className="h-44 flex items-center justify-center mb-4">
                <div className="relative w-36 h-40">
                  <div className="absolute inset-0 -rotate-6 rounded-2xl bg-surface border border-border shadow-soft" />
                  <div className="absolute inset-0 rotate-6 translate-x-3 translate-y-2 rounded-2xl bg-surface border border-border shadow-elevated flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-primary-soft flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-primary" />
                    </div>
                    <div className="space-y-1.5 w-20">
                      <div className="h-1.5 rounded-full bg-primary/35 w-full" />
                      <div className="h-1.5 rounded-full bg-primary/20 w-3/4 mx-auto" />
                    </div>
                  </div>
                </div>
              </div>
              <h3 className="text-xl font-bold tracking-tight text-ink leading-snug">
                Turn ideas into build-ready plans
              </h3>
              <p className="text-xs text-muted mt-2 leading-relaxed">
                Generate 17 engineering sections, ADRs, Mermaid diagrams, security audits, and downloadable developer packages in seconds.
              </p>
              <Link to="/create" className="block mt-5">
                <Button variant="dark" className="w-full">
                  New Blueprint <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </Card>

            {pinnedProjects.length > 0 && (
              <Card className="p-5">
                <p className="text-xs font-semibold text-ink mb-3">Pinned Projects</p>
                <div className="space-y-2">
                  {pinnedProjects.map((p) => (
                    <Link
                      key={p.id}
                      to={`/projects/${p.id}`}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-canvas hover:bg-subtle transition-colors"
                    >
                      <span className="text-xs font-medium text-ink truncate">{p.name}</span>
                      <Badge tone="neutral">{p.domain}</Badge>
                    </Link>
                  ))}
                </div>
              </Card>
            )}

            {!user?.twoFactorEnabled && (
              <Card className="p-5 border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10">
                <p className="text-xs font-semibold text-ink">Secure your workspace with 2FA</p>
                <p className="text-[11.5px] text-muted mt-1 leading-relaxed">
                  Enable TOTP Two-Factor Authentication with recovery codes in Settings → Security.
                </p>
                <Link to="/settings?tab=security" className="inline-block mt-3 text-xs font-semibold text-primary hover:underline">
                  Enable 2FA →
                </Link>
              </Card>
            )}
          </div>
        </div>
      </motion.div>
    </AppLayout>
  );
}
