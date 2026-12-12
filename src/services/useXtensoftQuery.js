// created by Lakshit Desai
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../core/api/queryClient';
import { useAuthStore } from '../store/stores';
import { isXtensoftApiEnabled } from './xtensoftApi';

export function useXtensoftQuery(key, request, options = {}) {
  const authenticated = useAuthStore(state => state.authenticated);
  const userId = useAuthStore(state => state.user?.id);
  const live = isXtensoftApiEnabled();
  const result = useQuery(
    {
      queryKey: ['xtensoft', userId, ...key],
      queryFn: ({ signal }) => request(signal),
      retry: false,
      staleTime: 30000,
      gcTime: live ? 300000 : 0,
      ...options,
      // A caller may further restrict a query, but cannot fetch private data signed out.
      enabled: live && authenticated && options.enabled !== false,
    },
    queryClient,
  );
  return { ...result, live };
}
export const refreshWorkspaceData = () =>
  queryClient.invalidateQueries({ queryKey: ['xtensoft'] });
