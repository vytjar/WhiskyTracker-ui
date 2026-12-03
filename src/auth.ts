import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { fetchClient, type Schemas } from './api/client';
import { errorStatus } from './api/errors';

export const meQueryKey = ['get', '/api/me'] as const;

/** The signed-in user, `null` when signed out (the API answers 401), `undefined` while loading. */
export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: async (): Promise<Schemas['MeDto'] | null> => {
      try {
        const { data } = await fetchClient.GET('/api/me');
        return data!;
      } catch (error) {
        if (errorStatus(error) === 401) return null;
        throw error;
      }
    },
    staleTime: 5 * 60_000,
  });
}

/**
 * A 401 from an /api/me/* call means the session ended while /api/me was still cached: re-check
 * it, so pages offer "Sign in" instead of an error that retrying can't fix.
 */
export function recheckSessionOn401(client: QueryClient, error: unknown) {
  if (errorStatus(error) === 401) void client.invalidateQueries({ queryKey: meQueryKey });
}

/**
 * Where the "Sign in" link goes. Sign-in is a browser navigation, not a fetch: the API sends the
 * browser to Google and back to `returnPath` with the session cookie set.
 */
export function signInHref(returnPath: string): string {
  // Only same-origin paths are accepted; anything odd goes back to the start page.
  const safe = returnPath.startsWith('/') && !returnPath.startsWith('//') ? returnPath : '/';
  return `/api/auth/login?${new URLSearchParams({ returnUrl: safe })}`;
}

/** Signs out, then forgets the user and anything cached under /api/me (watchlist, alerts). */
export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await fetchClient.POST('/api/auth/logout');
    },
    onSuccess: () => {
      client.removeQueries({
        predicate: (q) => typeof q.queryKey[1] === 'string' && q.queryKey[1].startsWith('/api/me/'),
      });
      client.setQueryData(meQueryKey, null);
    },
  });
}
