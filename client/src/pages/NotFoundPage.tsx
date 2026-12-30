import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">404</p>
      <h1 className="text-3xl font-bold text-ink mt-2">Page not found</h1>
      <p className="text-sm text-muted mt-2 max-w-sm">
        The blueprint or page you were looking for does not exist or may have been moved.
      </p>
      <Link to="/dashboard" className="mt-6">
        <Button variant="dark">Return to Workspace</Button>
      </Link>
    </div>
  );
}
