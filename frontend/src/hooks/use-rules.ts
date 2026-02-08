'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { Rule } from '@/lib/types';

export function useRules(projectId: string) {
  const [rules, setRules] = useState<Rule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<Rule[]>(`/v1/projects/${projectId}/rules`);
      setRules(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to fetch rules';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { rules, isLoading, error, refresh };
}
