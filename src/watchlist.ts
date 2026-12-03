import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { fetchClient, type Schemas } from './api/client';
import { errorStatus } from './api/errors';
import { meQueryKey, useMe } from './auth';

export type WatchlistItem = Schemas['WatchlistItemDto'];

export const watchlistQueryKey = ['get', '/api/me/watchlist'] as const;

/** The signed-in user's watchlist; disabled (no data) while signed out. */
export function useWatchlist() {
  const me = useMe();
  const client = useQueryClient();
  return useQuery({
    queryKey: watchlistQueryKey,
    queryFn: async () => {
      try {
        return (await fetchClient.GET('/api/me/watchlist')).data!;
      } catch (error) {
        // The session ended while /api/me was still cached: re-check it, so the page offers
        // "Sign in" instead of a load error that retrying can't fix.
        if (errorStatus(error) === 401) void client.invalidateQueries({ queryKey: meQueryKey });
        throw error;
      }
    },
    enabled: !!me.data,
  });
}

/**
 * The items that follow this product: the whole product, or one of its listings (as the contract
 * says to check). Product follows first.
 */
export function itemsFor(
  items: WatchlistItem[] | undefined,
  productId: number,
  listingIds: number[],
): WatchlistItem[] {
  if (!items) return [];
  const whole = items.filter((i) => i.productId === productId && i.listingId == null);
  const listings = items.filter((i) => i.listingId != null && listingIds.includes(i.listingId));
  return [...whole, ...listings];
}

/**
 * The price a target is compared with: the followed listing's shelf price, or the product's
 * lowest current shelf price.
 */
export function currentPrice(item: WatchlistItem): number | null {
  return item.listing ? item.listing.price : (item.product?.lowestPrice ?? null);
}

/**
 * Buyable at or below the target, as the API's targetReached alert means it: in stock (and for a
 * listing, still listed). `lowestPrice` falls back to out-of-stock listings, so the price alone
 * isn't enough.
 */
export function atOrBelowTarget(item: WatchlistItem): boolean {
  const price = currentPrice(item);
  const buyable = item.listing
    ? item.listing.inStock && item.listing.isActive
    : (item.product?.inStock ?? false);
  return buyable && price != null && item.targetPrice != null && price <= item.targetPrice;
}

/*
 * Each write cancels an in-flight watchlist GET before touching the cache: that GET started before
 * the write, so its answer would put the old list back.
 */

async function upsert(client: QueryClient, item: WatchlistItem) {
  await client.cancelQueries({ queryKey: watchlistQueryKey });
  client.setQueryData<WatchlistItem[]>(watchlistQueryKey, (items) =>
    items ? [item, ...items.filter((i) => i.id !== item.id)] : [item],
  );
}

async function replace(client: QueryClient, item: WatchlistItem) {
  await client.cancelQueries({ queryKey: watchlistQueryKey });
  client.setQueryData<WatchlistItem[]>(watchlistQueryKey, (items) =>
    items?.map((i) => (i.id === item.id ? item : i)),
  );
}

async function remove(client: QueryClient, id: number) {
  await client.cancelQueries({ queryKey: watchlistQueryKey });
  client.setQueryData<WatchlistItem[]>(watchlistQueryKey, (items) =>
    items?.filter((i) => i.id !== id),
  );
}

/** A 401 on a write means the session ended: let the header and pages show "Sign in" again. */
function onWriteError(client: QueryClient) {
  return (error: unknown) => {
    if (errorStatus(error) === 401) void client.invalidateQueries({ queryKey: meQueryKey });
  };
}

/** Follow a product. Idempotent on the API side: following again returns the existing item. */
export function useFollow() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['FollowRequest'] & { productId: number }) =>
      (await fetchClient.POST('/api/me/watchlist', { body })).data!,
    onSuccess: (item) => upsert(client, item),
    onError: onWriteError(client),
  });
}

/** Set or clear (null) the alert price of a watchlist item. */
export function useSetTarget() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      targetPrice,
    }: Schemas['UpdateWatchlistItemRequest'] & { id: number }) =>
      (
        await fetchClient.PATCH('/api/me/watchlist/{id}', {
          params: { path: { id } },
          body: { targetPrice },
        })
      ).data!,
    onSuccess: (item) => replace(client, item),
    onError: (error, { id }) => {
      // Gone already (unfollowed on another device): drop it here too.
      if (errorStatus(error) === 404) void remove(client, id);
      onWriteError(client)(error);
    },
  });
}

export function useUnfollow() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      try {
        await fetchClient.DELETE('/api/me/watchlist/{id}', { params: { path: { id } } });
      } catch (error) {
        // Already gone is what we wanted.
        if (errorStatus(error) !== 404) throw error;
      }
    },
    onSuccess: (_, id) => remove(client, id),
    onError: onWriteError(client),
  });
}

export type TargetParse = { ok: true; value: number | null } | { ok: false; message: string };

/**
 * Reads a target price as typed: "79,99", "79.99", "79,99 €". Empty means no target. The API wants
 * more than 0 and at most 2 decimals.
 */
export function parseTarget(text: string): TargetParse {
  const t = text.replace(/€/g, '').replace(/\s/g, '').replace(',', '.');
  if (t === '') return { ok: true, value: null };
  if (!/^\d+(\.\d{1,2})?$/.test(t)) {
    return { ok: false, message: 'Enter a price in euros, e.g. 79,99.' };
  }
  const value = Number(t);
  if (!(value > 0)) return { ok: false, message: 'The price must be more than 0.' };
  return { ok: true, value };
}

/** A target as the input shows it: "79,99". */
export function targetText(value: number | null): string {
  return value == null ? '' : value.toFixed(2).replace('.', ',');
}
