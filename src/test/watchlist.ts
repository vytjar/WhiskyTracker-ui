import type { Schemas } from '../api/client';
import { mockApi } from './api';

type Item = Schemas['WatchlistItemDto'];

export const me: Schemas['MeDto'] = {
  displayName: 'Ona Petraitė',
  email: 'ona@example.com',
  avatarUrl: null,
};

export const summary = (
  over: Partial<Schemas['ProductSummary']> = {},
): Schemas['ProductSummary'] => ({
  id: 680,
  name: 'Lagavulin 16 YO',
  brand: 'Lagavulin',
  ageYears: 16,
  volumeMl: 700,
  abv: 43,
  imageUrl: null,
  lowestPrice: 86.29,
  lowestPriceStore: { code: 'drinkas', name: 'Drinkas' },
  storeCount: 3,
  inStock: true,
  ...over,
});

export const watchItem = (over: Partial<Item> = {}): Item => ({
  id: 1,
  productId: 680,
  listingId: null,
  targetPrice: null,
  createdAt: '2026-12-01T10:00:00Z',
  product: summary(),
  listing: null,
  ...over,
});

/**
 * A signed-in user and an in-memory watchlist behind GET/POST /api/me/watchlist and
 * PATCH/DELETE /api/me/watchlist/{id}, like the API: POST is idempotent per product.
 */
export function mockWatchlist(initial: Item[] = [], products: Schemas['ProductSummary'][] = []) {
  const state = {
    items: [...initial],
    nextId: 100,
    /** While set, a GET answers with the list as it was when the GET arrived, once this resolves. */
    hold: null as Promise<void> | null,
  };
  mockApi('/api/me', me);
  mockApi('/api/me/watchlist', async (_url, request) => {
    if (request.method === 'GET') {
      const snapshot = [...state.items];
      if (state.hold) await state.hold;
      return { body: snapshot };
    }
    const body = (await request.json()) as Schemas['FollowRequest'];
    const existing = state.items.find((i) => i.productId === body.productId && i.listingId == null);
    if (existing) return { body: existing };
    const product =
      products.find((p) => p.id === body.productId) ?? summary({ id: body.productId! });
    const item = watchItem({
      id: state.nextId++,
      productId: body.productId!,
      targetPrice: body.targetPrice ?? null,
      createdAt: new Date().toISOString(),
      product,
    });
    state.items.push(item);
    return { status: 201, body: item };
  });
  for (const id of [...initial.map((i) => i.id), 100, 101, 102]) {
    mockApi(`/api/me/watchlist/${id}`, async (_url, request) => {
      const index = state.items.findIndex((i) => i.id === id);
      if (index < 0) return { status: 404, body: { status: 404, title: 'Not Found' } };
      if (request.method === 'DELETE') {
        state.items.splice(index, 1);
        return { status: 204 };
      }
      const { targetPrice } = (await request.json()) as Schemas['UpdateWatchlistItemRequest'];
      state.items[index] = { ...state.items[index]!, targetPrice };
      return { body: state.items[index] };
    });
  }
  return state;
}
