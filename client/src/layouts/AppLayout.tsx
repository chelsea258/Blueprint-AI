import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  Folder,
  Heart,
  Home,
  Layers,
  LayoutTemplate,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { apiRequest } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { cn, getInitials } from '@/utils/cn';
import type { NotificationItem } from '@/types';

function useBreadcrumb() {
  const { pathname } = useLocation();
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/create') return 'Create Blueprint';
  if (pathname.startsWith('/sessions')) return 'Architecture Sessions';
  if (pathname.startsWith('/projects/')) return 'Blueprint Studio';
  if (pathname === '/projects') return 'Projects';
  if (pathname === '/favorites') return 'Favorites';
  if (pathname === '/templates') return 'Templates';
  if (pathname === '/settings') return 'Settings';
  if (pathname === '/admin') return 'Administration';
  return 'Workspace';
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, clearSession } = useAuthStore();
  const { theme, toggleTheme, sidebarOpen, setSidebarOpen, setCommandOpen, addToast } = useUiStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const breadcrumb = useBreadcrumb();
  const [notifOpen, setNotifOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications'),
    refetchInterval: 30_000,
  });

  const handleLogout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    clearSession();
    qc.clear();
    addToast({ type: 'info', title: 'Signed out' });
    navigate('/login');
  };

  const handleMarkAllRead = async () => {
    await apiRequest('/notifications/read', { method: 'POST' });
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: Home },
    { to: '/create', label: 'Create Blueprint', icon: Plus },
    { to: '/sessions', label: 'Architecture Sessions', icon: Layers },
    { to: '/projects', label: 'Projects', icon: Folder },
    { to: '/favorites', label: 'Favorites', icon: Heart },
    { to: '/templates', label: 'Templates', icon: LayoutTemplate },
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Administration', icon: Shield }] : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-surface to-subtle border-r border-border">
      <div className="h-16 px-5 flex items-center justify-between">
        <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
          <BrandLogo size="sm" />
        </Link>
        <button
          autoFocus={sidebarOpen}
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors',
                  isActive
                    ? 'bg-primary-soft text-primary font-semibold shadow-card'
                    : 'text-muted hover:bg-subtle hover:text-ink',
                )
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-subtle transition-colors">
          <div className="w-9 h-9 rounded-full bg-primary-soft text-primary text-xs font-semibold flex items-center justify-center shrink-0 overflow-hidden">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              getInitials(user?.name || 'User')
            )}
          </div>
          <Link
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 min-w-0"
          >
            <p className="text-xs font-semibold text-ink truncate">{user?.name}</p>
            <p className="text-[11px] text-muted truncate">{user?.email}</p>
          </Link>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex" onKeyDown={(e) => { if (e.key === "Escape") { setSidebarOpen(false); setNotifOpen(false); } }}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[250px] shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-[260px] max-w-[82vw] h-full shadow-elevated">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-surface/90 backdrop-blur-md border-b border-border px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-muted hover:text-ink hover:bg-subtle"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-muted truncate">
              <span className="hidden sm:inline">Workspace</span>
              <span className="hidden sm:inline mx-2 opacity-50">/</span>
              <span className="text-ink font-medium">{breadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden sm:flex items-center justify-between gap-4 w-56 md:w-80 h-9.5 py-2 px-3.5 rounded-xl bg-canvas border border-border text-sm text-muted hover:border-primary/40 transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 shrink-0" />
                Search projects…
              </span>
              <kbd className="text-[11px] px-1.5 py-0.5 rounded bg-surface border border-border text-muted">
                Ctrl K
              </kbd>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-muted hover:text-ink hover:bg-subtle transition-colors"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-xl text-muted hover:text-ink hover:bg-subtle transition-colors"
                aria-expanded={notifOpen}
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {(notifData?.unreadCount ?? 0) > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-surface border border-border rounded-2xl shadow-elevated z-20 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                      <span className="text-xs font-semibold text-ink">Notifications</span>
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[11px] text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-border">
                      {(notifData?.notifications || []).length === 0 ? (
                        <p className="text-xs text-muted text-center py-6">You are all caught up.</p>
                      ) : (
                        notifData!.notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={cn(
                              'w-full text-left px-4 py-3 hover:bg-subtle transition-colors',
                              !n.isRead && 'bg-primary-soft/40',
                            )}
                          >
                            <p className="text-xs font-semibold text-ink">{n.title}</p>
                            <p className="text-[11.5px] text-muted mt-0.5 line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 xl:p-9 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
