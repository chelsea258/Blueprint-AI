import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { LoginPage } from '@/pages/LoginPage';
import { ProtectedRoute } from './ProtectedRoute';

const auth = vi.hoisted(() => ({ isAuthenticated: true, user: { role: 'USER' } }));
vi.mock('@/store/authStore', () => ({ useAuthStore: () => auth }));
vi.mock('@/store/uiStore', () => ({ useUiStore: () => ({}) }));

it('keeps login and recovery controls without demo shortcuts', () => {
  render(<MemoryRouter><LoginPage /></MemoryRouter>);
  expect(screen.getByRole('button', { name: /sign in/i })).toBeVisible();
  expect(screen.getByRole('link', { name: /register/i })).toHaveAttribute('href', '/register');
  expect(screen.getByRole('link', { name: /forgot password/i })).toHaveAttribute('href', '/forgot-password');
  expect(screen.queryByText(/demo|admin account/i)).toBeNull();
});

it('only renders protected administration content for an administrator', () => {
  const page = () => <MemoryRouter><ProtectedRoute adminOnly>Private analytics</ProtectedRoute></MemoryRouter>;
  auth.user.role = 'USER';
  const { rerender } = render(page());
  expect(screen.getByText('403 Forbidden')).toBeVisible();
  expect(screen.queryByText('Private analytics')).toBeNull();
  auth.user.role = 'ADMIN';
  rerender(page());
  expect(screen.getByText('Private analytics')).toBeVisible();
});
