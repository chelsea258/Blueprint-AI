import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SafeUser } from '@/types';

interface AuthState {
  user: SafeUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isNewUser: boolean;
  setSession: (payload: { user: SafeUser; accessToken: string; refreshToken: string; isNewUser?: boolean }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: SafeUser) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isNewUser: false,
      setSession: ({ user, accessToken, refreshToken, isNewUser = false }) =>
        set({ user, accessToken, refreshToken, isAuthenticated: true, isNewUser }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setUser: (user) => set({ user }),
      clearSession: () =>
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isNewUser: false }),
    }),
    {
      name: 'blueprint-ai-auth',
    },
  ),
);
