import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button, Input } from '@/components/ui';
import { apiRequest, ApiError } from '@/services/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ message: string; resetTokenDev?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSent(res.message);
      if (res.resetTokenDev) setDevToken(res.resetTokenDev);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to process request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your account email and we will send reset instructions.">
      {sent ? (
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm text-ink">{sent}</p>
          {devToken && (
            <div className="p-3 rounded-xl bg-subtle text-xs text-muted break-all">
              Dev preview reset link:{' '}
              <Link to={`/reset-password?token=${devToken}`} className="text-primary underline">
                Open reset page
              </Link>
            </div>
          )}
          <Link to="/login" className="block text-xs text-primary hover:underline">
            Return to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div role="alert" className="p-3 rounded-xl bg-red-50 text-xs text-red-700 border border-red-200">{error}</div>}
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-ink mb-1.5">Email address</label>
            <Input id="email" autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Send reset link
          </Button>
          <p className="text-center text-xs text-muted">
            <Link to="/login" className="text-primary hover:underline">Back to sign in</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password" subtitle="Use at least 8 characters with uppercase and a number.">
      {done ? (
        <div className="text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <p className="text-sm text-ink">Password updated and all previous sessions revoked.</p>
          <Link to="/login">
            <Button className="w-full">Sign in with new password</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div role="alert" className="p-3 rounded-xl bg-red-50 text-xs text-red-700 border border-red-200">{error}</div>}
          <div>
            <label htmlFor="token" className="block text-xs font-medium text-ink mb-1.5">Reset token</label>
            <Input id="token" autoComplete="off" required value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <div>
            <label htmlFor="newPassword" className="block text-xs font-medium text-ink mb-1.5">New password</label>
            <Input id="newPassword" autoComplete="new-password" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
