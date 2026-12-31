import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Cpu, Database, Server, ShieldCheck } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge, Button, Card, Skeleton } from '@/components/ui';
import type { SafeUser } from '@/types';
import { apiRequest } from '@/services/api';
import { formatRelativeDate } from '@/utils/cn';

export function AdminPage() {
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiRequest<any>('/admin/overview'),
    refetchInterval: 20_000,
  });

  const suspension = useMutation({
    mutationFn: ({ id, suspended }: { id: string; suspended: boolean }) =>
      apiRequest('/admin/users/' + id + '/suspension', {
        method: 'PATCH', body: JSON.stringify({ suspended }),
      }),
    onSuccess: () => refetch(),
  });
  if (error) return <AppLayout><p role="alert">{error.message}</p></AppLayout>;
  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
        </div>
      </AppLayout>
    );
  }

  const s = data?.summary;
  const h = data?.systemHealth;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Administration</h1>
            <p className="text-sm text-muted mt-1">
              Usage analytics, AI provider telemetry, prompt logs, and live system health.
            </p>
          </div>
          <Link to="/settings?tab=providers" className="action">Configure AI providers</Link>
          <Badge tone="success">
            <Activity className="w-3 h-3 mr-1" /> System {h?.status || 'healthy'}
          </Badge>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5">
            <p className="text-xs text-muted">Total Users</p>
            <p className="text-2xl font-bold text-ink mt-1">{s?.totalUsers ?? 0}</p>
            <p className="text-[11px] text-muted mt-1">{s?.twoFactorAdopted ?? 0} using 2FA</p>
          </Card>
          <Card className="p-5">
            <p className="text-xs text-muted">Projects / Blueprints</p>
            <p className="text-2xl font-bold text-ink mt-1">{s?.totalProjects ?? 0} / {s?.totalBlueprints ?? 0}</p>
            <p className="text-[11px] text-muted mt-1">{s?.totalExports ?? 0} exports generated</p>
          </Card>
          <Card className="p-5">
            <p className="text-xs text-muted">Prompt Calls</p>
            <p className="text-2xl font-bold text-ink mt-1">{s?.totalPromptCalls ?? 0}</p>
            <p className="text-[11px] text-muted mt-1">{s?.avgLatencyMs ?? 0}ms avg latency</p>
          </Card>
          <Card className="p-5">
            <p className="text-xs text-muted">Tokens Processed</p>
            <p className="text-2xl font-bold text-ink mt-1">{(s?.totalTokens ?? 0).toLocaleString()}</p>
            <p className="text-[11px] text-muted mt-1">Across all providers</p>
          </Card>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6">
            <h2 className="text-sm font-semibold text-ink mb-4">Projects by Domain</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.domainBreakdown || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(107,114,128,0.2)" />
                  <XAxis dataKey="domain" tick={{ fontSize: 12, fill: '#6B7280' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366F1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Server className="w-4 h-4 text-primary" /> System Health
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted inline-flex items-center gap-1.5"><Database className="w-3.5 h-3.5" /> Storage Mode</span>
                <span className="font-mono text-ink">{h?.storageMode}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted">Redis / Queue</span>
                <span className="font-mono text-ink">{h?.queue?.mode}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted">Node Runtime</span>
                <span className="font-mono text-ink">{h?.nodeVersion}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted">Memory (Heap / RSS)</span>
                <span className="font-mono text-ink">{h?.memoryMb?.heapUsed} MB / {h?.memoryMb?.rss} MB</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted">Process Uptime</span>
                <span className="font-mono text-ink">{h?.uptimeSeconds}s</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Provider Monitoring */}
        <Card className="p-6 overflow-x-auto">
          <h2 className="text-sm font-semibold text-ink mb-4 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-primary" /> AI Provider Monitoring
          </h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="pb-2.5 font-medium">Provider</th>
                <th className="pb-2.5 font-medium">Default Model</th>
                <th className="pb-2.5 font-medium">Calls</th>
                <th className="pb-2.5 font-medium">Avg Latency</th>
                <th className="pb-2.5 font-medium">Tokens</th>
                <th className="pb-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(data?.providerStats || []).map((p: any) => (
                <tr key={p.provider}>
                  <td className="py-3 font-medium text-ink">{p.displayName}</td>
                  <td className="py-3 font-mono text-muted">{p.defaultModel}</td>
                  <td className="py-3 text-ink">{p.calls}</td>
                  <td className="py-3 text-ink">{p.avgLatencyMs}ms</td>
                  <td className="py-3 text-ink">{p.tokensUsed.toLocaleString()}</td>
                  <td className="py-3">
                    <Badge tone={p.status === 'operational' ? 'success' : 'warning'}>{p.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold text-ink">Users</h2>
          {suspension.error && <p role="alert">{suspension.error.message}</p>}
          {(data?.users || []).map((u: SafeUser & { suspended: boolean }) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-border text-sm">
              <div>{u.name} · {u.email}<p className="text-xs text-muted">{u.role}{u.suspended && ' · Suspended'}</p></div>
              {u.role === 'USER' && (
                <Button size="sm" variant={u.suspended ? 'secondary' : 'danger'} disabled={suspension.isPending}
                  onClick={() => {
                    if (u.suspended || window.confirm('Suspend ' + u.email + ' and revoke all sessions?')) {
                      suspension.mutate({ id: u.id, suspended: !u.suspended });
                    }
                  }}>
                  {u.suspended ? 'Restore access' : 'Suspend'}
                </Button>
              )}
            </div>
          ))}
        </Card>
        <Card className="p-6">
          <h2 className="font-semibold text-ink">Recent audit events</h2>
          {(data?.recentAuditLogs || []).map((event: any) => (
            <p key={event.id} className="py-2 text-xs break-all border-b border-border">
              {event.action} · {event.status} · {formatRelativeDate(event.createdAt)} · {event.userId || 'Anonymous'}
              {event.details?.userId && ' → ' + event.details.userId}
            </p>
          ))}
        </Card>

        {/* Prompt Logs */}
        <Card className="p-6 overflow-x-auto">
          <h2 className="text-sm font-semibold text-ink mb-4 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" /> Recent Prompt Logs
          </h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="pb-2.5 font-medium">Operation</th>
                <th className="pb-2.5 font-medium">Provider</th>
                <th className="pb-2.5 font-medium">Model</th>
                <th className="pb-2.5 font-medium">Tokens</th>
                <th className="pb-2.5 font-medium">Latency</th>
                <th className="pb-2.5 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(data?.recentPromptLogs || []).slice(0, 12).map((l: any) => (
                <tr key={l.id}>
                  <td className="py-2.5 font-mono text-ink">{l.operation}</td>
                  <td className="py-2.5 text-muted">{l.provider}</td>
                  <td className="py-2.5 font-mono text-muted">{l.model}</td>
                  <td className="py-2.5 text-ink">{l.tokensIn + l.tokensOut}</td>
                  <td className="py-2.5 text-ink">{l.latencyMs}ms</td>
                  <td className="py-2.5 text-muted">{formatRelativeDate(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </AppLayout>
  );
}
