import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { apiRequest, ApiError } from '@/services/api';
import { useUiStore } from '@/store/uiStore';
import { useProviderChoice } from '@/hooks/useProviderChoice';
import type { AIProviderType } from '@/types';
import { DOMAINS } from '@/utils/constants';

export function CreateBlueprintPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { addToast } = useUiStore();

  const { provider, setProvider, options, unavailable } = useProviderChoice();

  const [name, setName] = useState(params.get('name') || '');
  const [domain, setDomain] = useState(params.get('domain') || 'SaaS');
  const [ideaPrompt, setIdeaPrompt] = useState(params.get('idea') || '');
  const [targetUsers, setTargetUsers] = useState('');
  const [expectedScale, setExpectedScale] = useState('');
  const [budget, setBudget] = useState('$150–$400/mo');
  const [timelineWeeks, setTimelineWeeks] = useState(10);
  const [deploymentTarget, setDeploymentTarget] = useState('Docker + Managed PostgreSQL + Redis');
  const [error, setError] = useState('');

  useEffect(() => {
    if (params.get('name')) setName(params.get('name')!);
    if (params.get('domain')) setDomain(params.get('domain')!);
    if (params.get('idea')) setIdeaPrompt(params.get('idea')!);
  }, [params]);

  const createMut = useMutation({
    mutationFn: () =>
      apiRequest<{ project: { id: string } }>('/projects', {
        method: 'POST',
        body: JSON.stringify({
          name,
          domain,
          ideaPrompt,
          provider,
          autoGenerate: true,
          metadata: {
            targetUsers: targetUsers || undefined,
            expectedScale: expectedScale || undefined,
            budget: budget || undefined,
            timelineWeeks: Number(timelineWeeks) || 10,
            deploymentTarget: deploymentTarget || undefined,
          },
        }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      addToast({
        type: 'success',
        title: 'Blueprint generated!',
        message: '17 engineering sections, diagrams, ADRs, and Developer Package are ready.',
      });
      navigate(`/projects/${res.project.id}`);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Unable to generate blueprint');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Please enter a project name.');
    if (ideaPrompt.trim().length < 10) return setError('Describe your idea in at least 10 characters.');
    createMut.mutate();
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
            Stage 1 of 10 · Idea Intake
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-ink mt-1">Create a new Blueprint</h1>
          <p className="text-sm text-muted mt-1.5">
            Describe your software idea and constraints. Blueprint AI runs an 11-step Solution Architect
            reasoning pipeline to generate your complete engineering blueprint.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="provider" className="block text-xs font-semibold text-ink mb-1.5">AI provider</label>
              <select id="provider" value={provider} onChange={(e) => setProvider(e.target.value as AIProviderType)}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-border text-sm text-ink">
                {options.length ? options.map((p) => (
                  <option key={p.type} value={p.type} disabled={!p.isEnabled}>{p.displayName}{p.requiresApiKey && !p.hasApiKey ? ' (needs key)' : ''}</option>
                )) : <option value={provider}>{provider}</option>}
              </select>
              <p className="mt-2 text-xs text-muted">
                {unavailable && 'Your default needs setup. Offline is selected. '}
                The provider writes the executive assessment. The built-in engine creates the structured sections.{' '}
                <Link className="text-primary underline" to="/settings?tab=free-ai">Free AI options</Link>
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="project-name" className="block text-xs font-semibold text-ink mb-1.5">Project Name *</label>
                <Input id="project-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. CampusHub, FinLedger, MedSync"
                  required
                />
              </div>
              <div>
                <label htmlFor="domain" className="block text-xs font-semibold text-ink mb-1.5">Domain</label>
                <select id="domain"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-surface border border-border text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  {DOMAINS.filter((d) => d !== 'All').map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="idea" className="block text-xs font-semibold text-ink mb-1.5">
                Describe your software idea *
              </label>
              <Textarea id="idea"
                rows={5}
                value={ideaPrompt}
                onChange={(e) => setIdeaPrompt(e.target.value)}
                placeholder="Explain who uses the product, core workflows, integrations, security/compliance requirements (e.g., HIPAA, PCI-DSS, SOC 2), and what makes it unique…"
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="target-users" className="block text-xs font-medium text-ink mb-1.5">Target Users</label>
                <Input id="target-users" value={targetUsers} onChange={(e) => setTargetUsers(e.target.value)} placeholder="e.g. Students, SMBs, Clinicians" />
              </div>
              <div>
                <label htmlFor="scale" className="block text-xs font-medium text-ink mb-1.5">Expected Scale</label>
                <Input id="scale" value={expectedScale} onChange={(e) => setExpectedScale(e.target.value)} placeholder="e.g. 50,000 MAU across 3 regions" />
              </div>
              <div>
                <label htmlFor="budget" className="block text-xs font-medium text-ink mb-1.5">Monthly Budget Target</label>
                <Input id="budget" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="$150–$400/mo" />
              </div>
              <div>
                <label htmlFor="timeline" className="block text-xs font-medium text-ink mb-1.5">Target Timeline (Weeks)</label>
                <Input id="timeline"
                  type="number"
                  min={2}
                  max={104}
                  value={timelineWeeks}
                  onChange={(e) => setTimelineWeeks(Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <label htmlFor="deployment" className="block text-xs font-medium text-ink mb-1.5">Preferred Deployment Target</label>
              <Input id="deployment"
                value={deploymentTarget}
                onChange={(e) => setDeploymentTarget(e.target.value)}
                placeholder="Docker Compose, AWS ECS, Fly.io, Render, Cloud Run"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-border">
              <p className="text-xs text-muted">
                Generates 17 sections · 10-framework comparison · 6 DB comparison · OWASP & 2FA audit · 6 diagrams · ADRs · Developer Package
              </p>
              <Button type="submit" variant="dark" size="lg" loading={createMut.isPending}>
                <Sparkles className="w-4 h-4" />
                {createMut.isPending ? 'Architecting Blueprint…' : 'Generate Blueprint'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppLayout>
  );
}
