import { useEffect, useId, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { useUiStore } from '@/store/uiStore';

export function MermaidDiagram({ code, title }: { code: string; title: string }) {
  const { theme } = useUiStore();
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: theme === 'dark' ? 'dark' : 'neutral',
          securityLevel: 'strict',
          fontFamily: 'Inter, system-ui, sans-serif',
        });
        const { svg: rendered } = await mermaid.render(`bp-mmd-${rawId}-${Date.now()}`, code);
        if (!cancelled) {
          setSvg(rendered);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to render Mermaid syntax');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, theme, rawId]);

  const handleDownloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative bg-surface border border-border rounded-xl p-4 overflow-x-auto min-h-[260px]">
      {svg && (
        <button
          onClick={handleDownloadSvg}
          className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-surface border border-border text-muted hover:text-ink transition-colors shadow-sm"
        >
          <Download className="w-3.5 h-3.5" /> SVG
        </button>
      )}
      {error ? (
        <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
          <p className="font-semibold mb-1">Diagram syntax check</p>
          <p className="font-mono whitespace-pre-wrap">{error}</p>
        </div>
      ) : svg ? (
        <div
          ref={containerRef}
          className="flex justify-center items-center [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="h-[220px] flex items-center justify-center text-sm text-muted">
          Rendering diagram…
        </div>
      )}
    </div>
  );
}
