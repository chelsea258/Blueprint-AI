import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock, LayoutTemplate } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge, Button, Card, Skeleton } from '@/components/ui';
import { apiRequest } from '@/services/api';

interface TemplateItem {
  id: string;
  name: string;
  domain: string;
  description: string;
  ideaPrompt: string;
  tags: string[];
  estimatedWeeks: number;
}

export function TemplatesPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['templates'],
    queryFn: () => apiRequest<{ templates: TemplateItem[] }>('/projects/templates'),
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Blueprint Templates</h1>
          <p className="text-sm text-muted mt-1">
            Choose a brief, then tailor the requirements to your project.
          </p>
        </div>

        {isError ? (
          <Card className="p-5 flex items-center justify-between gap-3">
            <p role="alert" className="text-danger text-sm">Could not load templates.</p>
            <Button variant="secondary" onClick={() => refetch()}>Retry</Button>
          </Card>
        ) : isLoading ? (
          <div role="status" aria-label="Loading templates" className="grid md:grid-cols-2 gap-5">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
          </div>
        ) : !data?.templates.length ? (
          <p className="text-sm text-muted">No templates are available yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {(data?.templates || []).map((tpl) => (
              <Card key={tpl.id} className="p-6 flex flex-col justify-between hover:border-primary/40 transition-colors">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LayoutTemplate className="w-4 h-4 text-primary" />
                      <Badge tone="primary">{tpl.domain}</Badge>
                    </div>
                    <span className="text-xs text-muted inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> ~{tpl.estimatedWeeks} weeks
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-ink mt-3">{tpl.name}</h2>
                  <p className="text-sm text-muted mt-1.5 leading-relaxed">{tpl.description}</p>
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {tpl.tags.map((tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ))}
                  </div>
                </div>
                <Button
                  variant="secondary"
                  className="mt-6 w-full"
                  onClick={() => {
                    const qs = new URLSearchParams({
                      name: tpl.name,
                      domain: tpl.domain,
                      idea: tpl.ideaPrompt,
                    });
                    navigate(`/create?${qs.toString()}`);
                  }}
                >
                  Use Template <ArrowRight className="w-4 h-4" />
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
