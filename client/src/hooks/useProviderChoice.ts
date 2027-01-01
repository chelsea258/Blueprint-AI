import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { apiRequest } from '@/services/api';
import type { AIProviderType, ProviderConfigView } from '@/types';

type ProviderOption = Pick<
  ProviderConfigView,
  'type' | 'displayName' | 'isEnabled' | 'requiresApiKey' | 'hasApiKey'
> & {
  personalModel?: string;
  defaultModel?: string;
};

export function useProviderChoice(scope?: string, initial?: AIProviderType) {
  const { user } = useAuthStore();
  const [choice, select] = useState<{ scope?: string; provider: AIProviderType }>();
  const setProvider = (provider: AIProviderType) => select({ scope, provider });
  const { data } = useQuery({
    queryKey: ['providers', user?.id, 'options'],
    queryFn: () => apiRequest<{ providers: ProviderOption[] }>('/settings/provider-options'),
  });
  const options = data?.providers ?? [];
  const preferred =
    (choice?.scope === scope ? choice?.provider : undefined) ??
    initial ??
    user?.preferredProvider ??
    'OFFLINE';
  const unavailable = options.some((p) => p.type === preferred && !p.isEnabled);
  const provider = unavailable ? 'OFFLINE' : preferred;
  return { provider, setProvider, options, unavailable };
}
