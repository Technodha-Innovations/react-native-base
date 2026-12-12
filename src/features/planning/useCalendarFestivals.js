// created by Lakshit Desai
import { useQueries } from '@tanstack/react-query';
import { queryClient } from '../../core/api/queryClient';
import { useAuthStore } from '../../store/stores';
import { isXtensoftApiEnabled, xtensoftApi } from '../../services/xtensoftApi';
import { listData, monthKey, dateKey } from './planningModel';

export function useCalendarFestivals(days, enabled = true) {
  const authenticated = useAuthStore(state => state.authenticated);
  const userId = useAuthStore(state => state.user?.id);
  const months = [...new Set(days.map(monthKey))];
  const live = isXtensoftApiEnabled();
  const queries = useQueries(
    {
      queries: months.map(month => ({
        queryKey: ['xtensoft', userId, 'festivals', month],
        queryFn: async ({ signal }) => {
          const [year, number] = month.split('-').map(Number);
          return listData(
            await xtensoftApi.festivals(
              { from: `${month}-01`, to: dateKey(new Date(year, number, 0)) },
              signal,
            ),
          ).filter(item => item.is_active !== false);
        },
        enabled: live && authenticated && enabled,
        staleTime: 300000,
        retry: false,
        refetchOnWindowFocus: false,
      })),
    },
    queryClient,
  );
  const byDay = {};
  for (const query of queries)
    for (const festival of query.data || []) {
      if (!festival.festival_date || !festival.name) continue;
      (byDay[festival.festival_date] ||= []).push(festival);
    }
  return {
    byDay,
    error: queries.find(query => query.isError)?.error,
    retry: () =>
      Promise.allSettled(
        queries.filter(query => query.isError).map(query => query.refetch()),
      ),
  };
}
