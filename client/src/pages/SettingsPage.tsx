import { useProviderChoice } from '@/hooks/useProviderChoice';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  KeyRound,
  LogOut,
  Monitor,
  Palette,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge, Button, Card, Input, Modal } from '@/components/ui';
import { apiRequest, ApiError } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { formatRelativeDate } from '@/utils/cn';
import type { AIProviderType, ExportFormat, ProviderConfigView, SafeUser } from '@/types';

type Tab = 'free-ai' | 'profile' | 'security' | 'providers' | 'exports' | 'appearance';

export function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const initialTab = (params.get('tab') as Tab) || 'profile';
  const [tab, setTab] = useState<Tab>(initialTab);
  const { user, setUser, clearSession } = useAuthStore();
  const { theme, setTheme, addToast } = useUiStore();
  const qc = useQueryClient();

  const switchTab = (next: Tab) => {
    setTab(next);
    setParams({ tab: next });
  };

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [organization, setOrganization] = useState(user?.organization || '');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // 2FA state
  const [setupData, setSetupData] = useState<{ secret: string; qrCodeDataUrl: string } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disableModal, setDisableModal] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');

  // Export prefs state
  const [defaultFormat, setDefaultFormat] = useState<ExportFormat>(user?.exportPreferences?.defaultFormat || 'ZIP');
  const [includeDiagrams, setIncludeDiagrams] = useState(user?.exportPreferences?.includeDiagrams ?? true);
  const [includeAdrs, setIncludeAdrs] = useState(user?.exportPreferences?.includeAdrs ?? true);
  const [includeCostEstimate, setIncludeCostEstimate] = useState(user?.exportPreferences?.includeCostEstimate ?? true);

  // Provider edit modal
  const [editingProvider, setEditingProvider] = useState<ProviderConfigView | null>(null);
  const [deploymentName, setDeploymentName] = useState('');
  const [provKey, setProvKey] = useState('');
  const [provModel, setProvModel] = useState('');
  const [provBaseUrl, setProvBaseUrl] = useState('');

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions-active'],
    queryFn: () => apiRequest<{ sessions: any[] }>('/auth/sessions'),
    enabled: tab === 'security',
  });

  const { data: providersData } = useQuery({
    queryKey: ['providers', user?.id],
    queryFn: () => apiRequest<{ providers: ProviderConfigView[] }>('/settings/providers'),
    enabled: tab === 'providers' && user?.role === 'ADMIN',
  });

  const profileMut = useMutation({
    onError: (err) => addToast({ type: 'error', title: err.message }),
    mutationFn: (body: Record<string, unknown>) =>
      apiRequest<{ user: SafeUser }>('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: (res) => {
      setUser(res.user);
      qc.invalidateQueries({ queryKey: ['providers'] });
      addToast({ type: 'success', title: 'Preferences saved' });
    },
  });

  const pwMut = useMutation({
    mutationFn: () =>
      apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      addToast({ type: 'success', title: 'Password updated' });
    },
    onError: (err) => addToast({ type: 'error', title: 'Failed', message: err instanceof ApiError ? err.message : undefined }),
  });

  const start2FAMut = useMutation({
    mutationFn: () => apiRequest<{ secret: string; qrCodeDataUrl: string }>('/auth/2fa/setup', { method: 'POST' }),
    onSuccess: (res) => setSetupData(res),
  });

  const enable2FAMut = useMutation({
    mutationFn: () =>
      apiRequest<{ user: SafeUser; backupCodes: string[] }>('/auth/2fa/verify-setup', {
        method: 'POST',
        body: JSON.stringify({ code: verifyCode }),
      }),
    onSuccess: (res) => {
      setUser(res.user);
      setBackupCodes(res.backupCodes);
      setSetupData(null);
      setVerifyCode('');
      addToast({ type: 'success', title: 'Two-Factor Authentication enabled!' });
    },
    onError: (err) => addToast({ type: 'error', title: 'Verification failed', message: err instanceof ApiError ? err.message : undefined }),
  });

  const disable2FAMut = useMutation({
    mutationFn: () =>
      apiRequest<{ user: SafeUser }>('/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({ password: disablePassword, code: disableCode }),
      }),
    onSuccess: (res) => {
      setUser(res.user);
      setDisableModal(false);
      setDisablePassword('');
      setDisableCode('');
      addToast({ type: 'warning', title: '2FA disabled' });
    },
    onError: (err) => addToast({ type: 'error', title: 'Could not disable 2FA', message: err instanceof ApiError ? err.message : undefined }),
  });

  const revokeSessionMut = useMutation({
    mutationFn: (id: string) => apiRequest(`/auth/sessions/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions-active'] });
      addToast({ type: 'info', title: 'Session revoked' });
    },
  });

  const logoutAllMut = useMutation({
    mutationFn: () => apiRequest('/auth/logout-everywhere', { method: 'POST' }),
    onSuccess: () => {
      clearSession();
      addToast({ type: 'info', title: 'Signed out from all devices' });
    },
  });

  const { options } = useProviderChoice();
  const [personalType, setPersonalType] = useState<AIProviderType>(user?.preferredProvider === 'OFFLINE' ? 'OPENROUTER' : user?.preferredProvider ?? 'OPENROUTER');
  const [personalKey, setPersonalKey] = useState('');
  const [personalModel, setPersonalModel] = useState('');
  const selected = options.find(p => p.type === personalType);
  const personalAI = useMutation({
    mutationFn: async (action: 'connect' | 'disconnect' | 'default') => {
      if (action !== 'default') {
        await apiRequest('/settings/personal-providers/' + personalType, action === 'connect'
          ? { method: 'PUT', body: JSON.stringify({ apiKey: personalKey.trim(), model: personalModel.trim() || selected?.personalModel }) }
          : { method: 'DELETE' });
        setPersonalKey('');
        setPersonalModel('');
      }
      if (action !== 'disconnect' || user?.preferredProvider === personalType) {
        await profileMut.mutateAsync({ preferredProvider: action === 'disconnect' ? 'OFFLINE' : personalType });
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['providers'] }),
  });

  const saveProviderMut = useMutation({
    onError: (err) => addToast({ type: 'error', title: err.message }),
    mutationFn: () =>
      apiRequest('/settings/providers', {
        method: 'PUT',
        body: JSON.stringify({
          provider: editingProvider!.type,
          apiKey: provKey.trim() || undefined,
          model: provModel.trim() || undefined,
          baseUrl: provBaseUrl.trim() || undefined,
          deploymentName: editingProvider!.type === 'AZURE_OPENAI' ? deploymentName.trim() : undefined,
          isEnabled: true,
        }),
      }),
    onSuccess: () => {
      setEditingProvider(null);
      setProvKey('');
      qc.invalidateQueries({ queryKey: ['providers'] });
      addToast({ type: 'success', title: 'Provider configuration saved (API key encrypted)' });
    },
  });

  const testProviderMut = useMutation({
    onError: (err) => addToast({ type: 'error', title: err.message }),
    mutationFn: (type: AIProviderType) =>
      apiRequest<{ ok: boolean; latencyMs: number; message: string }>(`/settings/providers/${type}/test`, { method: 'POST' }),
    onSuccess: (res) => {
      addToast({
        type: res.ok ? 'success' : 'warning',
        title: res.ok ? `Connected (${res.latencyMs}ms)` : 'Connection check failed',
        message: res.message,
      });
      qc.invalidateQueries({ queryKey: ['providers'] });
    },
  });

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'free-ai', label: 'Personal AI', icon: Cpu },
    { id: 'security', label: 'Security & 2FA', icon: ShieldCheck },
    ...(user?.role === 'ADMIN' ? [{ id: 'providers' as const, label: 'AI Providers', icon: Cpu }] : []),
    { id: 'exports', label: 'Exports', icon: Download },
    { id: 'appearance', label: 'Appearance', icon: Palette },
  ];

  return (
    <AppLayout>
      <div className="space-y-6 max-w-5xl">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Settings</h1>
          <p className="text-sm text-muted mt-1">
            Manage your profile, security, export defaults, and theme.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => switchTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  tab === t.id ? 'bg-primary-soft text-primary' : 'text-muted hover:text-ink hover:bg-subtle'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* PROFILE */}
        {tab === 'profile' && (
          <Card className="p-6 space-y-5 max-w-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Profile Information</h2>
              <Badge tone={user?.emailVerified ? 'success' : 'warning'}>
                {user?.emailVerified ? 'Email verified' : 'Unverified email'}
              </Badge>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-ink mb-1.5">Full name</label>
                <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="email" className="block text-xs font-medium text-ink mb-1.5">Email</label>
                <Input id="email" value={user?.email || ''} disabled className="opacity-70" />
              </div>
              <div>
                <label htmlFor="job" className="block text-xs font-medium text-ink mb-1.5">Job Title</label>
                <Input id="job" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
              </div>
              <div>
                <label htmlFor="organization" className="block text-xs font-medium text-ink mb-1.5">Organization</label>
                <Input id="organization" value={organization} onChange={(e) => setOrganization(e.target.value)} />
              </div>
            </div>
            <Button
              loading={profileMut.isPending}
              onClick={() => profileMut.mutate({ name, jobTitle, organization })}
            >
              Save Profile
            </Button>
          </Card>
        )}

        {/* SECURITY & 2FA */}
        {tab === 'security' && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-ink">Two-Factor Authentication (TOTP 2FA)</h2>
                      <Badge tone={user?.twoFactorEnabled ? 'success' : 'warning'}>
                        {user?.twoFactorEnabled ? 'Enabled' : 'Recommended'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted mt-1 max-w-xl leading-relaxed">
                      Protect your Blueprint AI workspace using any authenticator app (Google Authenticator, 1Password, Authy, Microsoft Authenticator). Secrets are encrypted with AES-256-GCM.
                    </p>
                  </div>
                </div>
                {user?.twoFactorEnabled ? (
                  <Button variant="secondary" onClick={() => setDisableModal(true)}>
                    Disable 2FA
                  </Button>
                ) : (
                  !setupData && (
                    <Button variant="dark" loading={start2FAMut.isPending} onClick={() => start2FAMut.mutate()}>
                      <KeyRound className="w-4 h-4" /> Enable 2FA
                    </Button>
                  )
                )}
              </div>

              {setupData && (
                <div className="mt-6 pt-6 border-t border-border grid sm:grid-cols-2 gap-6 items-center">
                  <div className="flex flex-col items-center p-4 bg-white rounded-2xl border border-border w-fit mx-auto">
                    <img src={setupData.qrCodeDataUrl} alt="2FA QR Code" className="w-44 h-44" />
                    <p className="text-[11px] text-gray-500 mt-2 font-mono select-all">{setupData.secret}</p>
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-ink">Scan QR code & verify</h3>
                    <ol className="text-xs text-muted space-y-1.5 list-decimal pl-4">
                      <li>Open your authenticator app and scan the QR code.</li>
                      <li>Or manually enter the Base32 secret key shown underneath.</li>
                      <li>Enter the 6-digit code below to activate 2FA and generate recovery codes.</li>
                    </ol>
                    <Input
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="Enter 6-digit code"
                      className="font-mono tracking-widest"
                    />
                    <div className="flex gap-2">
                      <Button variant="primary" loading={enable2FAMut.isPending} onClick={() => enable2FAMut.mutate()}>
                        Verify & Activate
                      </Button>
                      <Button variant="secondary" onClick={() => setSetupData(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {backupCodes && (
                <div className="mt-6 p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Save your single-use recovery codes
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        navigator.clipboard.writeText(backupCodes.join('\n'));
                        addToast({ type: 'success', title: 'Recovery codes copied' });
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy all
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs mt-2">
                    {backupCodes.map((c) => (
                      <div key={c} className="px-3 py-1.5 rounded-lg bg-surface border border-border text-center text-ink">
                        {c}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            {/* Change Password */}
            <Card className="p-6 max-w-2xl space-y-4">
              <h2 className="text-base font-semibold text-ink">Change Password</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="current-password" className="block text-xs font-medium text-ink mb-1.5">Current password</label>
                  <Input id="current-password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="new-password" className="block text-xs font-medium text-ink mb-1.5">New password</label>
                  <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </div>
              </div>
              <Button loading={pwMut.isPending} onClick={() => pwMut.mutate()}>
                Update Password
              </Button>
            </Card>

            {/* Active Sessions */}
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Active Sessions</h2>
                  <p className="text-xs text-muted">Manage signed-in devices across your account.</p>
                </div>
                <Button variant="danger" size="sm" onClick={() => logoutAllMut.mutate()}>
                  <LogOut className="w-3.5 h-3.5" /> Logout Everywhere
                </Button>
              </div>
              <div className="divide-y divide-border">
                {(sessionsData?.sessions || []).map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-3 gap-4">
                    <div className="flex items-center gap-3">
                      <Monitor className="w-4 h-4 text-muted" />
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          {s.deviceName || 'Browser'} {s.isCurrent && <Badge tone="primary" className="ml-1.5">Current</Badge>}
                        </p>
                        <p className="text-[11px] text-muted">
                          {s.ipAddress || 'local'} · Last seen {formatRelativeDate(s.lastSeenAt)}
                        </p>
                      </div>
                    </div>
                    {!s.isCurrent && (
                      <Button size="sm" variant="ghost" onClick={() => revokeSessionMut.mutate(s.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-danger" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {tab === 'free-ai' && (
          <Card className="p-6 max-w-2xl space-y-4">
            <h2 className="font-semibold text-ink">Personal AI</h2>
            <p className="text-sm text-muted">
              Current default: {options.find(p => p.type === user?.preferredProvider)?.displayName || user?.preferredProvider}.
              Offline uses no API key. Hosted providers receive your prompts and project context.
              Connection tests and automatic generation may incur charges.
            </p>
            <label className="block text-sm font-medium" htmlFor="personal-provider">AI provider</label>
            <select id="personal-provider" className="w-full h-10 px-3 rounded-xl bg-surface border border-border text-sm"
              value={personalType} disabled={personalAI.isPending}
              onChange={e => {
                setPersonalType(e.target.value as AIProviderType);
                setPersonalKey('');
                setPersonalModel('');
                personalAI.reset();
              }}>
              {options.map(p => <option key={p.type} value={p.type}>{p.displayName}{p.personalModel ? ' (connected)' : ''}</option>)}
            </select>
            {selected?.defaultModel && (
              <>
                <p className="text-sm text-muted">
                  Your key stays in server memory for this sign-in. Reconnect after signing out or a server restart.
                  {personalType === 'OPENROUTER' && ' The openrouter/free route can use different models. Availability and quotas vary.'}
                  {personalType === 'GEMINI' && <a className="underline text-primary" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer"> Google AI Studio keys</a>}
                </p>
                <label htmlFor="personal-model" className="block text-sm font-medium">Model ID</label>
                <Input id="personal-model" placeholder={selected.personalModel || selected.defaultModel}
                  disabled={personalAI.isPending} value={personalModel} onChange={e => setPersonalModel(e.target.value)} />
                <label htmlFor="personal-key" className="block text-sm font-medium">Personal API key</label>
                <Input id="personal-key" type="password" autoComplete="off" disabled={personalAI.isPending}
                  placeholder={'Paste your ' + selected.displayName + ' key'} value={personalKey} onChange={e => setPersonalKey(e.target.value)} />
                <Button loading={personalAI.isPending && personalAI.variables === 'connect'}
                  disabled={!personalKey.trim() || personalAI.isPending} onClick={() => personalAI.mutate('connect')}>
                  Test and use {selected.displayName}
                </Button>
              </>
            )}
            {selected && !selected.isEnabled && !selected.defaultModel &&
              <p className="text-sm text-muted">This provider requires a server connection configured by an administrator.</p>}
            <div className="flex flex-wrap gap-3">
              {selected?.isEnabled && <Button variant="secondary" disabled={personalAI.isPending || !!personalKey || !!personalModel}
                onClick={() => personalAI.mutate('default')}>Use {selected.displayName} as default</Button>}
              {selected?.personalModel && <Button variant="secondary" disabled={personalAI.isPending}
                onClick={() => personalAI.mutate('disconnect')}>Disconnect {selected.displayName}</Button>}
            </div>
            {personalAI.error && <p role="alert" className="text-sm text-danger">{personalAI.error.message}</p>}
            {personalAI.isSuccess && <p role="status" className="text-sm">{personalAI.variables === 'disconnect' ? 'Personal key disconnected.' : 'Default provider updated.'}</p>}
          </Card>
        )}

        {/* AI PROVIDERS */}
        {tab === 'providers' && user?.role !== 'ADMIN' && <p>403 Forbidden. Administrator access required.</p>}
        {tab === 'providers' && user?.role === 'ADMIN' && (
          <div className="grid md:grid-cols-2 gap-4">
            <p className="md:col-span-2 text-sm text-muted">Configure a provider, test the connection, then set your default. Ollama and LM Studio must be reachable from the backend. On Render, localhost points to Render.</p>
            {(providersData?.providers || []).map((p) => (
              <Card key={p.type} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{p.displayName}</h3>
                      <p className="text-[11px] font-mono text-muted mt-0.5">{p.model}</p>
                    </div>
                    {p.isDefault ? (
                      <Badge tone="success">Active default</Badge>
                    ) : p.hasApiKey ? (
                      <Badge tone="primary">{p.maskedApiKey ? 'Key stored' : 'Server key'}</Badge>
                    ) : (
                      <Badge tone="neutral">{p.requiresApiKey ? 'Needs key' : 'Local'}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted mt-2 leading-relaxed">{p.description}</p>
                  {p.maskedApiKey && (
                    <p className="text-[11px] font-mono text-ink mt-2">Key: {p.maskedApiKey}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mt-5 pt-3 border-t border-border">
                  {!p.isDefault && p.isEnabled && (
                    <Button
                      size="sm"
                      variant="dark"
                      onClick={() => {
                        profileMut.mutate({ preferredProvider: p.type });
                      }}
                    >
                      Set Default
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingProvider(p);
                      setDeploymentName(p.deploymentName);
                      setProvModel(p.model);
                      setProvBaseUrl(p.baseUrl);
                      setProvKey('');
                    }}
                  >
                    Configure
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={testProviderMut.isPending}
                    onClick={() => testProviderMut.mutate(p.type)}
                  >
                    Test
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* EXPORTS */}
        {tab === 'exports' && (
          <Card className="p-6 max-w-2xl space-y-5">
            <h2 className="text-base font-semibold text-ink">Export Preferences</h2>
            <div>
              <label htmlFor="format" className="block text-xs font-medium text-ink mb-1.5">Default Export Format</label>
              <select id="format"
                value={defaultFormat}
                onChange={(e) => setDefaultFormat(e.target.value as ExportFormat)}
                className="w-full h-10 px-3.5 rounded-xl bg-surface border border-border text-sm text-ink"
              >
                {(['ZIP', 'PDF', 'DOCX', 'MARKDOWN', 'JSON'] as ExportFormat[]).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2.5 text-sm text-ink">
              <label className="flex items-center gap-2.5">
                <input type="checkbox" checked={includeDiagrams} onChange={(e) => setIncludeDiagrams(e.target.checked)} />
                Include Mermaid architecture diagrams
              </label>
              <label className="flex items-center gap-2.5">
                <input type="checkbox" checked={includeAdrs} onChange={(e) => setIncludeAdrs(e.target.checked)} />
                Include Architecture Decision Records (ADRs)
              </label>
              <label className="flex items-center gap-2.5">
                <input type="checkbox" checked={includeCostEstimate} onChange={(e) => setIncludeCostEstimate(e.target.checked)} />
                Include infrastructure cost model
              </label>
            </div>
            <Button
              loading={profileMut.isPending}
              onClick={() =>
                profileMut.mutate({
                  exportPreferences: {
                    defaultFormat,
                    includeDiagrams,
                    includeAdrs,
                    includeCostEstimate,
                    includeReasoningTrace: true,
                  },
                })
              }
            >
              Save Export Preferences
            </Button>
          </Card>
        )}

        {/* APPEARANCE */}
        {tab === 'appearance' && (
          <Card className="p-6 max-w-2xl space-y-4">
            <h2 className="text-base font-semibold text-ink">Theme</h2>
            <p className="text-xs text-muted">Choose your preferred calm workspace surface.</p>
            <div className="grid grid-cols-2 gap-4">
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setTheme(mode)}
                  className={`p-5 rounded-xl border text-left transition-all ${
                    theme === mode ? 'border-primary bg-primary-soft/50 ring-2 ring-primary/20' : 'border-border hover:border-primary/40'
                  }`}
                >
                  <p className="text-sm font-semibold capitalize text-ink">{mode} Mode</p>
                  <p className="text-xs text-muted mt-1">
                    {mode === 'light' ? 'Crisp #FAFAFA canvas & #FFFFFF cards' : 'Low-glare charcoal slate workspace'}
                  </p>
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Disable 2FA Modal */}
      <Modal
        open={disableModal}
        onClose={() => setDisableModal(false)}
        title="Disable Two-Factor Authentication"
        subtitle="Confirm your password and a valid authenticator code."
      >
        <div className="space-y-4">
          <Input
            type="password"
            placeholder="Current password"
            value={disablePassword}
            onChange={(e) => setDisablePassword(e.target.value)}
          />
          <Input
            placeholder="6-digit TOTP or backup code"
            value={disableCode}
            onChange={(e) => setDisableCode(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDisableModal(false)}>Cancel</Button>
            <Button variant="danger" loading={disable2FAMut.isPending} onClick={() => disable2FAMut.mutate()}>
              Confirm Disable
            </Button>
          </div>
        </div>
      </Modal>

      {/* Configure Provider Modal */}
      <Modal
        open={Boolean(editingProvider)}
        onClose={() => setEditingProvider(null)}
        title={`Configure ${editingProvider?.displayName || ''}`}
        subtitle="API keys are encrypted at rest with AES-256-GCM before storage."
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="model" className="block text-xs font-medium text-ink mb-1.5">Model</label>
            <Input id="model" list={editingProvider?.type === 'OLLAMA' ? 'local-models' : undefined}
              value={provModel} onChange={(e) => setProvModel(e.target.value)} />
            {editingProvider?.type === 'OLLAMA' && (
              <datalist id="local-models">
                {['qwen3', 'deepseek-r1', 'llama3.3', 'mistral-small', 'gemma3'].map(tag => <option key={tag} value={tag} />)}
              </datalist>
            )}
          </div>
          {editingProvider?.type === 'AZURE_OPENAI' && (
            <label className="block text-xs text-ink">Azure deployment name
              <Input value={deploymentName} onChange={(e) => setDeploymentName(e.target.value)} />
            </label>
          )}
          {editingProvider?.supportsBaseUrl && (
            <div>
              <label htmlFor="endpoint" className="block text-xs font-medium text-ink mb-1.5">Base URL</label>
              <Input id="endpoint" value={provBaseUrl} onChange={(e) => setProvBaseUrl(e.target.value)} />
            </div>
          )}
          {editingProvider?.requiresApiKey && (
            <div>
              <label htmlFor="api-key" className="block text-xs font-medium text-ink mb-1.5">API Key (leave blank to keep existing)</label>
              <Input id="api-key" type="password" value={provKey} onChange={(e) => setProvKey(e.target.value)} placeholder="sk-..." />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditingProvider(null)}>Cancel</Button>
            <Button variant="dark" loading={saveProviderMut.isPending} onClick={() => saveProviderMut.mutate()}>
              Save Config
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
