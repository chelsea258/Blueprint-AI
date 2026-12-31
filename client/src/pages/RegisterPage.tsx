import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button, Input } from '@/components/ui';
import { apiRequest, ApiError } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import type { SafeUser } from '@/types';

const schema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  organization: z.string().optional(),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Include an uppercase letter')
    .regex(/[0-9]/, 'Include a number'),
});

type RegisterForm = z.infer<typeof schema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuthStore();
  const { addToast } = useUiStore();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: RegisterForm) => {
    setError('');
    try {
      const res = await apiRequest<{
        accessToken: string;
        refreshToken: string;
        user: SafeUser;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setSession({ user: res.user, accessToken: res.accessToken, refreshToken: res.refreshToken, isNewUser: true });
      addToast({
        type: 'success',
        title: 'Account created',
        message: 'You can enable 2FA anytime in Settings → Security.',
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create account');
    }
  };

  return (
    <AuthLayout
      title="Create your workspace"
      subtitle="Start turning software ideas into build-ready engineering blueprints."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="name" className="block text-xs font-medium text-ink mb-1.5">Full name</label>
          <Input id="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} placeholder="Full name" {...register('name')} />
          {errors.name && <p role="alert" id="name-error" className="text-xs text-danger mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-medium text-ink mb-1.5">Work email</label>
          <Input id="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} type="email" placeholder="you@company.com" {...register('email')} />
          {errors.email && <p role="alert" id="email-error" className="text-xs text-danger mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="organization" className="block text-xs font-medium text-ink mb-1.5">Organization (optional)</label>
          <Input id="organization" autoComplete="organization" placeholder="Acme Labs" {...register('organization')} />
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-medium text-ink mb-1.5">Password</label>
          <Input id="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} type="password" placeholder="Min 8 chars, uppercase & number" {...register('password')} />
          {errors.password && <p role="alert" id="password-error" className="text-xs text-danger mt-1">{errors.password.message}</p>}
        </div>

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Create account
        </Button>

        <p className="text-center text-xs text-muted pt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
