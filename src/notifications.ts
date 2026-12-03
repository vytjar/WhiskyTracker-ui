import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { fetchClient, type Schemas } from './api/client';
import { errorStatus } from './api/errors';
import { recheckSessionOn401, useMe } from './auth';

export type Notification = Schemas['NotificationDto'];
type Page = Schemas['PagedResultOfNotificationDto'];

export const PAGE_SIZE = 20;

const listKey = ['get', '/api/me/notifications'] as const;
export const unreadCountKey = ['get', '/api/me/notifications/unread-count'] as const;

/** Unread alerts, for the badge on the Alerts tab; disabled (no data) while signed out. */
export function useUnreadCount() {
  const me = useMe();
  const client = useQueryClient();
  return useQuery({
    queryKey: unreadCountKey,
    queryFn: async () => {
      try {
        return (await fetchClient.GET('/api/me/notifications/unread-count')).data!.count;
      } catch (error) {
        recheckSessionOn401(client, error);
        throw error;
      }
    },
    enabled: !!me.data,
    // New alerts come after each scrape (three times a day); also refreshed on focus.
    refetchInterval: 5 * 60_000,
  });
}

export function useNotifications({ unreadOnly, page }: { unreadOnly: boolean; page: number }) {
  const me = useMe();
  const client = useQueryClient();
  const query = { unreadOnly: unreadOnly || undefined, page, pageSize: PAGE_SIZE };
  return useQuery({
    queryKey: [...listKey, query],
    queryFn: async ({ signal }) => {
      try {
        return (await fetchClient.GET('/api/me/notifications', { params: { query }, signal }))
          .data!;
      } catch (error) {
        recheckSessionOn401(client, error);
        throw error;
      }
    },
    enabled: !!me.data,
    placeholderData: keepPreviousData,
  });
}

/**
 * Marks alerts read in every cached page, in place: a row the user just read stays where it is
 * (even under "Unread") until the list is next loaded, instead of jumping away under their finger.
 */
async function markReadInCache(client: QueryClient, read: (n: Notification) => boolean) {
  // Only lists that have data: a page still on its first load must keep loading, since nothing
  // below starts it again.
  await client.cancelQueries({ queryKey: listKey, predicate: (q) => q.state.data !== undefined });
  const now = new Date().toISOString();
  client.setQueriesData<Page>(
    { queryKey: listKey },
    (page) =>
      page && {
        ...page,
        items: page.items.map((n) => (n.readAt == null && read(n) ? { ...n, readAt: now } : n)),
      },
  );
  // Stale, but not reloaded now (see above); the count is reloaded right away.
  void client.invalidateQueries({ queryKey: listKey, refetchType: 'none' });
  void client.invalidateQueries({ queryKey: unreadCountKey });
}

export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      try {
        await fetchClient.POST('/api/me/notifications/{id}/read', { params: { path: { id } } });
      } catch (error) {
        // Gone already: nothing left to read.
        if (errorStatus(error) !== 404) throw error;
      }
    },
    onSuccess: (_, id) => markReadInCache(client, (n) => n.id === id),
    onError: (error) => recheckSessionOn401(client, error),
  });
}

export function useMarkAllRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await fetchClient.POST('/api/me/notifications/read-all');
    },
    onSuccess: () => markReadInCache(client, () => true),
    onError: (error) => recheckSessionOn401(client, error),
  });
}
