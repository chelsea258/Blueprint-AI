import { Link } from 'react-router-dom';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useUiStore } from '@/store/uiStore';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { theme, toggleTheme } = useUiStore();

  return (
    <div className="min-h-screen brand-wash flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between max-w-7xl w-full mx-auto">
        <Link to="/">
          <BrandLogo size="sm" />
        </Link>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-muted hover:text-ink hover:bg-subtle transition-colors"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="auth-panel w-full max-w-[460px] rounded-2xl border border-border bg-surface/95 shadow-elevated p-6 sm:p-9 break-words">
          <div className="text-center mb-7">
            <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-muted mt-1.5">{subtitle}</p>
          </div>
          {children}
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            Blueprint AI secure sign-in
          </p>
        </div>
      </div>
    </div>
  );
}
