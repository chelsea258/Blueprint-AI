import { renderHook, act } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useProviderChoice } from './useProviderChoice';

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'user', preferredProvider: 'OPENAI' } }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: { providers: [
      { type: 'OPENAI', isEnabled: false },
      { type: 'OFFLINE', isEnabled: true },
      { type: 'GEMINI', isEnabled: true },
    ] },
  }),
}));

it('selects offline for a missing key and respects an explicit Gemini selection', () => {
  const { result, rerender } = renderHook(() => useProviderChoice());
  expect(result.current).toMatchObject({ provider: 'OFFLINE', unavailable: true });
  act(() => result.current.setProvider('GEMINI'));
  rerender();
  expect(result.current).toMatchObject({ provider: 'GEMINI', unavailable: false });
});
