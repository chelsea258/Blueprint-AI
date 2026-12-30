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
    <div className="min-h-screen bg-canvas flex flex-col">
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
        <div className="w-full max-w-[440px]">
          <div className="text-center mb-7">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-muted mt-1.5">{subtitle}</p>
          </div>
          <div className="bg-surface border border-border rounded-2xl shadow-soft p-7">{children}</div>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Protected with JWT rotation, AES-256-GCM encryption & TOTP 2FA
          </p>
        </div>
      </div>
    </div>
  );
}
