// created by Lakshit Desai
import {
  QueryClient,
  onlineManager,
  focusManager,
} from '@tanstack/react-query';
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000,
      gcTime: 300000,
      retry: (count, error) => count < 2 && error?.retryable === true,
      refetchOnWindowFocus: true,
    },
    mutations: { retry: false },
  },
});
export { onlineManager, focusManager };
// Explicit snapshots let feature repositories implement optimistic updates without
// copying server responses into global UI state.
export function optimisticMutation(queryKey, update, mutationFn) {
  return {
    mutationFn,
    onMutate: async input => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, old => update(old, input));
      return { previous };
    },
    onError: (_error, _input, context) =>
      queryClient.setQueryData(queryKey, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  };
}
