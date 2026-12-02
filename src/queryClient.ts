import { QueryClient } from '@tanstack/react-query';
import { errorStatus } from './api/errors';

/** Retry once, but not client errors: a 400 or 404 won't change on a second try. */
export function retryOnce(failureCount: number, error: unknown): boolean {
  const status = errorStatus(error);
  if (status != null && status >= 400 && status < 500) return false;
  return failureCount < 1;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Prices change a few times a day; a minute keeps navigation snappy without going stale.
        staleTime: 60_000,
        retry: retryOnce,
        refetchOnWindowFocus: true,
      },
    },
  });
}
