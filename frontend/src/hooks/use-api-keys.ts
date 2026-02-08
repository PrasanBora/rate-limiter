'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { ApiKey } from '@/lib/types';

export function useApiKeys(projectId: string) {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<ApiKey[]>(`/v1/projects/${projectId}/keys`);
      setKeys(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to fetch API keys';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { keys, isLoading, error, refresh };
}
