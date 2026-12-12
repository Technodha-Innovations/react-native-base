// created by Lakshit Desai
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { responseData } from '../../services/xtensoftModels';
import { planningApi } from '../../services/planningApi';
import { usePlanningAccess } from '../planning/planningAccess';

// One shared query keeps the Review tab badge and the Review list in step.
export function useReviewPendingCount() {
  const access = usePlanningAccess();
  const query = useXtensoftQuery(
    ['review-pending-count'],
    async signal => responseData(await planningApi.pendingCount(signal)),
    {
      enabled: access.provider,
      staleTime: 0,
      refetchOnWindowFocus: 'always',
      refetchInterval: current => (current.state.error ? false : 30000),
    },
  );
  const value = Number(
    query.data?.pending_count ?? query.data?.count ?? query.data?.total ?? 0,
  );
  return {
    ...query,
    count: Number.isFinite(value) ? value : 0,
  };
}
