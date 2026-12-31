import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { apiRequest } from '@/services/api';
import type { AIProviderType, ProviderConfigView } from '@/types';

export function useProviderChoice() {
  const { user } = useAuthStore();
  const [choice, setProvider] = useState<AIProviderType>();
  const { data } = useQuery({
    queryKey: ['providers', user?.id, 'options'],
    queryFn: () => apiRequest<{ providers: Pick<ProviderConfigView, 'type' | 'displayName' | 'isEnabled' | 'requiresApiKey' | 'hasApiKey'>[] }>('/settings/provider-options'),
  });
  const options = data?.providers ?? [];
  const preferred = choice ?? user?.preferredProvider ?? 'OFFLINE';
  const unavailable = options.some(p => p.type === preferred && !p.isEnabled);
  const provider = unavailable ? 'OFFLINE' : preferred;
  return { provider, setProvider, options, unavailable, canConfigure: user?.role === 'ADMIN' };
}
