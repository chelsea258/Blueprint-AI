import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Folder,
  Home,
  Layers,
  LayoutTemplate,
  Moon,
  Plus,
  Search,
  Settings,
  Shield,
  Sun,
} from 'lucide-react';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';

export function CommandPalette() {
  const { commandOpen, setCommandOpen, theme, toggleTheme } = useUiStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!commandOpen) setQuery('');
  }, [commandOpen]);

  if (!commandOpen) return null;

  const actions = [
    { label: 'Dashboard', group: 'Navigate', icon: Home, onSelect: () => navigate('/dashboard') },
    { label: 'Create Blueprint', group: 'Actions', icon: Plus, onSelect: () => navigate('/create') },
    { label: 'Architecture Sessions', group: 'Navigate', icon: Layers, onSelect: () => navigate('/sessions') },
    { label: 'All Projects', group: 'Navigate', icon: Folder, onSelect: () => navigate('/projects') },
    { label: 'Blueprint Templates', group: 'Navigate', icon: LayoutTemplate, onSelect: () => navigate('/templates') },
    { label: 'Settings & 2FA Security', group: 'Navigate', icon: Settings, onSelect: () => navigate('/settings?tab=security') },
    ...(user?.role === 'ADMIN'
      ? [{ label: 'Administration', group: 'Admin', icon: Shield, onSelect: () => navigate('/admin') }]
      : []),
    {
      label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
      group: 'Preferences',
      icon: theme === 'dark' ? Sun : Moon,
      onSelect: toggleTheme,
    },
  ];

  const filtered = actions.filter((a) =>
    a.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setCommandOpen(false)} />
      <div className="relative w-full max-w-lg bg-surface border border-border rounded-2xl shadow-elevated overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to pages, actions, or security settings…"
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <kbd className="text-[11px] px-1.5 py-0.5 rounded bg-subtle text-muted border border-border">Esc</kbd>
        </div>
        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-muted py-6">No matching commands found.</p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => {
                    item.onSelect();
                    setCommandOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-ink hover:bg-subtle transition-colors text-left"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-muted" />
                    {item.label}
                  </span>
                  <span className="text-[11px] text-muted">{item.group}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
