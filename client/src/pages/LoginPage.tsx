import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button, Input } from '@/components/ui';
import { apiRequest, ApiError } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import type { SafeUser } from '@/types';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/dashboard';
  const { setSession } = useAuthStore();
  const { addToast } = useUiStore();

  const [error, setError] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [challengeEmail, setChallengeEmail] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [verifying2FA, setVerifying2FA] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { rememberMe: true },
  });

  const onSubmit = async (values: LoginForm) => {
    setError('');
    try {
      const res = await apiRequest<
        | { requiresTwoFactor: true; challengeToken: string; userEmail: string }
        | { requiresTwoFactor: false; accessToken: string; refreshToken: string; user: SafeUser }
      >('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });

      if (res.requiresTwoFactor) {
        setChallengeToken(res.challengeToken);
        setChallengeEmail(res.userEmail);
        return;
      }

      setSession({
        user: res.user,
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      });
      addToast({ type: 'success', title: `Welcome back, ${res.user.name.split(' ')[0]}!` });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in');
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken || !totpCode.trim()) return;
    setError('');
    setVerifying2FA(true);
    try {
      const res = await apiRequest<{ accessToken: string; refreshToken: string; user: SafeUser }>(
        '/auth/2fa/verify-login',
        {
          method: 'POST',
          body: JSON.stringify({ challengeToken, code: totpCode.trim() }),
        },
      );
      setSession({
        user: res.user,
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      });
      addToast({ type: 'success', title: '2FA verified — welcome back!' });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid verification code');
    } finally {
      setVerifying2FA(false);
    }
  };

  const fillDemoAccount = (email: string, password: string) => {
    setValue('email', email);
    setValue('password', password);
  };

  if (challengeToken) {
    return (
      <AuthLayout
        title="Two-factor verification"
        subtitle={`Enter the 6-digit code from your authenticator app for ${challengeEmail}`}
      >
        <form onSubmit={handleVerify2FA} className="space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Authenticator code or backup recovery code
            </label>
            <Input
              autoFocus
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder="123456 or ABCD-1234"
              className="text-center tracking-widest font-mono text-base"
            />
          </div>

          <Button type="submit" className="w-full" size="lg" loading={verifying2FA}>
            <KeyRound className="w-4 h-4" /> Verify & Sign in
          </Button>

          <button
            type="button"
            onClick={() => {
              setChallengeToken(null);
              setTotpCode('');
              setError('');
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-muted hover:text-ink pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to login
          </button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue designing your engineering blueprints."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">Email address</label>
          <Input type="email" placeholder="you@company.com" {...register('email')} />
          {errors.email && <p className="text-xs text-danger mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-ink">Password</label>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input type="password" placeholder="••••••••" {...register('password')} />
          {errors.password && <p className="text-xs text-danger mt-1">{errors.password.message}</p>}
        </div>

        <label className="flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
          <input type="checkbox" className="rounded border-border text-primary" {...register('rememberMe')} />
          Remember me for 30 days
        </label>

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Sign in
        </Button>

        <div className="pt-3 border-t border-border">
          <p className="text-[11px] font-medium text-muted mb-2 text-center">Quick demo access</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fillDemoAccount('rufaro@blueprintai.dev', 'Demo@Blueprint2026!')}
            >
              Demo User
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fillDemoAccount('admin@blueprintai.dev', 'Admin@Blueprint2026!')}
            >
              Admin Account
            </Button>
          </div>
        </div>

        <p className="text-center text-xs text-muted pt-2">
          Don’t have an account?{' '}
          <Link to="/register" className="text-primary font-medium hover:underline">
            Create one free
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
