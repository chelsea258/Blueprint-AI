import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Button } from '@/components/ui';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useUiStore();
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-border/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-muted">
            <a href="#product" className="hover:text-ink transition-colors">Product</a>
            <a href="#how-it-works" className="hover:text-ink transition-colors">How it works</a>
            <a href="#templates" className="hover:text-ink transition-colors">Templates</a>
            <a href="#about" className="hover:text-ink transition-colors">About</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-muted hover:text-ink hover:bg-subtle transition-colors"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button variant="dark">Open Workspace</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="secondary">Sign in</Button>
                </Link>
                <Link to="/register">
                  <Button variant="dark">Get started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-surface py-12 mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <BrandLogo size="sm" />
            <span className="text-sm text-muted">From Idea to Production.</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-muted">
            <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:text-ink transition-colors">
              API Docs (OpenAPI)
            </a>
            <Link to="/login" className="hover:text-ink transition-colors">Sign in</Link>
            <Link to="/register" className="hover:text-ink transition-colors">Get started</Link>
            <span>© {new Date().getFullYear()} Blueprint AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
