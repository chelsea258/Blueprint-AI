import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Heart, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge, Button, Card, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiRequest } from '@/services/api';
import { useUiStore } from '@/store/uiStore';
import { DOMAINS } from '@/utils/constants';
import { formatRelativeDate, statusBadgeMeta } from '@/utils/cn';
import type { ProjectSummary } from '@/types';

export function ProjectsPage({ favoritesOnly = false }: { favoritesOnly?: boolean }) {
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('All');
  const qc = useQueryClient();
  const { addToast } = useUiStore();

  const { data, isLoading } = useQuery({
    queryKey: ['projects', favoritesOnly ? 'favorites' : 'all', search, domain],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (favoritesOnly) qs.set('filter', 'favorites');
      if (search.trim()) qs.set('search', search.trim());
      if (domain !== 'All') qs.set('domain', domain);
      return apiRequest<{ projects: ProjectSummary[] }>(`/projects?${qs.toString()}`);
    },
  });

  const patchMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      apiRequest(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiRequest(`/projects/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      addToast({ type: 'info', title: 'Project removed' });
    },
  });

  const projects = data?.projects || [];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-ink">
              {favoritesOnly ? 'Favorite Blueprints' : 'Projects'}
            </h1>
            <p className="text-sm text-muted mt-1">
              {favoritesOnly
                ? 'Quick access to the architecture plans you starred.'
                : 'Manage all your engineering blueprints, statuses, and progress.'}
            </p>
          </div>
          <Link to="/create">
            <Button variant="dark">
              <Plus className="w-4 h-4" /> Create Blueprint
            </Button>
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name, domain, or tag…"
              className="pl-10"
            />
          </div>
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="h-10 px-3.5 rounded-xl bg-surface border border-border text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/25"
          >
            {DOMAINS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title={favoritesOnly ? 'No favorite projects yet' : 'No matching projects'}
            description={
              favoritesOnly
                ? 'Click the heart icon on any blueprint to keep it right here.'
                : 'Try adjusting your search or create a new blueprint from scratch.'
            }
            action={<Link to="/create"><Button>Create Blueprint</Button></Link>}
          />
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {projects.map((p) => {
              const badge = statusBadgeMeta(p.status);
              return (
                <Card key={p.id} className="p-5 flex flex-col justify-between hover:border-primary/40 transition-colors">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone="neutral">{p.domain}</Badge>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => patchMut.mutate({ id: p.id, body: { isPinned: !p.isPinned } })}
                          className={`p-1.5 rounded-lg ${p.isPinned ? 'text-primary bg-primary-soft' : 'text-muted hover:bg-subtle'}`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => patchMut.mutate({ id: p.id, body: { isFavorite: !p.isFavorite } })}
                          className={`p-1.5 rounded-lg ${p.isFavorite ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/15' : 'text-muted hover:bg-subtle'}`}
                        >
                          <Heart className="w-3.5 h-3.5" fill={p.isFavorite ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete "${p.name}"?`)) deleteMut.mutate(p.id);
                          }}
                          className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-red-50 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <Link to={`/projects/${p.id}`} className="block mt-3 group">
                      <h3 className="text-base font-semibold text-ink group-hover:text-primary transition-colors">
                        {p.name}
                      </h3>
                      <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed">
                        {p.description}
                      </p>
                    </Link>
                  </div>

                  <div className="mt-5 pt-4 border-t border-border">
                    <div className="flex items-center justify-between text-[11px] text-muted mb-1.5">
                      <span>{p.progress}% · {p.confidenceScore ? `Confidence ${p.confidenceScore}%` : 'Draft'}</span>
                      <span className={`px-2 py-0.5 rounded-full border font-medium ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${p.progress}%` }} />
                    </div>
                    <p className="text-[11px] text-muted mt-2">Updated {formatRelativeDate(p.updatedAt)}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
