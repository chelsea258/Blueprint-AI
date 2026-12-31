import { expect, it, vi } from 'vitest';
import type { SafeUser } from '@/types';

it('keeps the first-session greeting through refresh and resets it on login', async () => {
  vi.stubGlobal('localStorage', window.sessionStorage);
  const { useAuthStore } = await import('./authStore');
  const session = { user: { name: 'Ada' } as SafeUser, accessToken: 'a', refreshToken: 'b' };
  const { setSession, setTokens, clearSession } = useAuthStore.getState();
  setSession({ ...session, isNewUser: true });
  setTokens('c', 'd');
  expect(JSON.parse(localStorage.getItem('blueprint-ai-auth')!).state.isNewUser).toBe(true);
  await useAuthStore.persist.rehydrate();
  expect(useAuthStore.getState().isNewUser).toBe(true);
  clearSession();
  expect(useAuthStore.getState().isNewUser).toBe(false);
  setSession(session);
  expect(useAuthStore.getState().isNewUser).toBe(false);
  clearSession();
  vi.unstubAllGlobals();
});
