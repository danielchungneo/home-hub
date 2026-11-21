import type { QueryClient, QueryKey } from '@tanstack/react-query';

/** Patch the cache now, return a rollback. Taps feel instant; the refetch confirms. */
export async function optimistic<T>(queryClient: QueryClient, queryKey: QueryKey, update: (old: T) => T) {
  await queryClient.cancelQueries({ queryKey });
  const previous = queryClient.getQueryData<T>(queryKey);
  if (previous !== undefined) queryClient.setQueryData<T>(queryKey, update(previous));
  return () => queryClient.setQueryData(queryKey, previous);
}

export const invalidate = (queryClient: QueryClient, ...roots: string[]) =>
  Promise.all(roots.map((root) => queryClient.invalidateQueries({ queryKey: [root] })));
