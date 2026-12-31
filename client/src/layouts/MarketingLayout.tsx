import { Link, useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useUiStore();
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen brand-wash flex flex-col">
      <header className="sticky top-0 z-40 bg-subtle/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2">
          <Link to="/" aria-label="Blueprint AI home" className="shrink-0">
            <BrandLogo className="max-[420px]:[&>span]:hidden" />
          </Link>

          <nav className="flex order-last lg:order-none w-full lg:w-auto justify-between items-center lg:gap-8 text-xs sm:text-sm font-medium">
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
              <Link to="/dashboard" className="action">Open Workspace</Link>
            ) : (
              <>
                <button onClick={() => navigate("/login")} className="text-sm font-medium px-2 py-2 hover:text-primary">Sign in</button>
                <Link to="/register" className="action">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-surface py-8 mt-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <BrandLogo size="sm" />
            <span className="text-sm text-muted">From Idea to Production.</span>
          </div>
          <div className="flex flex-wrap justify-center items-center gap-4 text-xs text-muted">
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
