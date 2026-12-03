import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Schemas } from '../api/client';
import { mockApi } from '../test/api';
import { renderAt } from '../test/render';
import { mockWatchlist, watchItem } from '../test/watchlist';

// jsdom has no canvas; the chart's data shaping is covered in history.test.ts.
vi.mock('../components/PriceChart', () => ({
  PriceChart: ({ data }: { data: { series: { store: { name: string } }[] } }) => (
    <div data-testid="chart">{data.series.map((s) => s.store.name).join(',')}</div>
  ),
}));

const store = (code: string, name: string) => ({ code, name });

const listing = (over: Partial<Schemas['ListingDto']>): Schemas['ListingDto'] => ({
  id: 1,
  store: store('rimi', 'Rimi'),
  url: 'https://rimi.lt/p/1',
  rawName: 'Viskis Lagavulin 16 YO 0,7 l',
  price: 89.99,
  inStock: true,
  priceSince: '2026-11-20T10:00:00Z',
  lastSeenAt: '2026-12-01T10:00:00Z',
  isActive: true,
  ...over,
});

const product: Schemas['ProductDetail'] = {
  id: 680,
  name: 'Lagavulin 16 YO',
  brand: 'Lagavulin',
  ageYears: 16,
  volumeMl: 700,
  abv: 43,
  ean: null,
  imageUrl: null,
  lowestPrice: 86.29,
  lowestPriceStore: store('drinkas', 'Drinkas'),
  storeCount: 3,
  inStock: true,
  listings: [
    listing({ id: 1, store: store('iki', 'IKI'), price: 79.99, inStock: false }),
    listing({ id: 2, store: store('rimi', 'Rimi'), price: 89.99 }),
    listing({ id: 3, store: store('drinkas', 'Drinkas'), price: 86.29 }),
    listing({ id: 4, store: store('barbora', 'Barbora'), price: 95, isActive: false }),
  ],
};

const history: Schemas['ProductHistory'] = {
  productId: 680,
  listings: [
    {
      listingId: 3,
      store: store('drinkas', 'Drinkas'),
      isActive: true,
      lastSeenAt: '2026-12-01T10:00:00Z',
      snapshots: [
        { scrapedAt: '2026-11-10T10:00:00Z', price: 89.5, inStock: true },
        { scrapedAt: '2026-11-25T10:00:00Z', price: 86.29, inStock: true },
      ],
    },
  ],
};

function mockProduct(h: Schemas['ProductHistory'] = history) {
  mockApi('/api/stores', []);
  mockApi('/api/products/680', product);
  mockApi('/api/products/680/history', h);
}

describe('ProductPage', () => {
  it('shows the product and its lowest shelf price', async () => {
    mockProduct();
    renderAt('/product/680');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lagavulin 16 YO' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Lagavulin · 16 yo · 700 ml · 43%')).toBeInTheDocument();
    expect(screen.getByText(/at Drinkas/)).toHaveTextContent(/^86,29\s€ at Drinkas$/);
  });

  it('lists stores: active and in stock first, cheapest first, with links out', async () => {
    mockProduct();
    renderAt('/product/680');
    const list = (await screen.findByRole('heading', { name: 'Shelf prices' })).nextElementSibling!;
    const rows = within(list as HTMLElement).getAllByRole('listitem');
    expect(
      rows.map((r) => within(r).getByText(/^(Drinkas|Rimi|IKI|Barbora)$/).textContent),
    ).toEqual(['Drinkas', 'Rimi', 'IKI', 'Barbora']);
    expect(rows[2]).toHaveTextContent('Out of stock');
    expect(rows[3]).toHaveTextContent('No longer listed');
    expect(within(rows[1]!).getByRole('link', { name: 'Open at Rimi' })).toHaveAttribute(
      'href',
      'https://rimi.lt/p/1',
    );
  });

  it('shows history as a chart and a table with previous prices', async () => {
    mockProduct();
    renderAt('/product/680');
    expect(await screen.findByTestId('chart')).toHaveTextContent('Drinkas');
    await userEvent.click(screen.getByText('Show as table'));
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent(/86,29\s€ \(was 89,50\s€\)/);
    expect(screen.queryByText(/No price changes/)).not.toBeInTheDocument();
  });

  it('says so when nothing has changed yet', async () => {
    mockProduct({
      productId: 680,
      listings: [{ ...history.listings[0]!, snapshots: [history.listings[0]!.snapshots[0]!] }],
    });
    renderAt('/product/680');
    expect(await screen.findByText(/No price changes since tracking started/)).toBeInTheDocument();
  });

  it('treats a 404 as not found (e.g. merged into another product)', async () => {
    mockApi('/api/stores', []);
    renderAt('/product/999');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Product not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Search for it' })).toHaveAttribute('href', '/');
  });

  it('treats a 404 without a status in its body as not found', async () => {
    mockApi('/api/stores', []);
    mockApi('/api/products/999', () => ({ status: 404, body: { title: 'Not Found' } }));
    renderAt('/product/999');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Product not found' }),
    ).toBeInTheDocument();
  });

  it('keeps the loaded product and history when a background refetch fails', async () => {
    let fail = false;
    mockApi('/api/stores', []);
    mockApi('/api/products/680', () => (fail ? { status: 502 } : { body: product }));
    mockApi('/api/products/680/history', () => (fail ? { status: 502 } : { body: history }));
    const { client } = renderAt('/product/680');
    await screen.findByRole('heading', { level: 1, name: 'Lagavulin 16 YO' });
    await screen.findByTestId('chart');

    fail = true;
    await act(() => client.refetchQueries());
    expect(await screen.findAllByText(/Couldn't refresh/)).toHaveLength(2);
    expect(screen.getByRole('heading', { level: 1, name: 'Lagavulin 16 YO' })).toBeInTheDocument();
    expect(screen.getByTestId('chart')).toBeInTheDocument();
  });
});

describe('ProductPage: follow', () => {
  it('offers sign-in to follow when signed out', async () => {
    mockProduct();
    mockApi('/api/me', () => ({ status: 401, body: { status: 401, title: 'Unauthorized' } }));
    renderAt('/product/680');
    expect(await screen.findByRole('link', { name: 'Sign in to follow' })).toHaveAttribute(
      'href',
      '/api/auth/login?returnUrl=%2Fproduct%2F680',
    );
  });

  it('follows, sets an alert price and unfollows', async () => {
    mockProduct();
    const state = mockWatchlist();
    renderAt('/product/680');

    await userEvent.click(await screen.findByRole('button', { name: 'Follow', pressed: false }));
    const following = await screen.findByRole('button', { name: '✓ Following', pressed: true });
    expect(state.items).toMatchObject([{ productId: 680, targetPrice: null }]);
    const post = fetchCalls().find((r) => r.method === 'POST')!;
    expect(post.headers.get('Content-Type')).toBe('application/json');

    await userEvent.click(screen.getByRole('button', { name: 'Set an alert price' }));
    await userEvent.type(screen.getByLabelText(/at or below/), '80{Enter}');
    expect(await screen.findByText('80,00 €')).toBeInTheDocument();
    expect(state.items[0]!.targetPrice).toBe(80);

    await userEvent.click(following);
    expect(await screen.findByRole('button', { name: 'Follow' })).toBeInTheDocument();
    expect(state.items).toEqual([]);
  });

  it('shows a follow of one store’s listing instead of offering a second follow', async () => {
    mockProduct();
    mockWatchlist([
      watchItem({
        id: 1,
        productId: null,
        listingId: 2,
        listing: {
          id: 2,
          store: store('rimi', 'Rimi'),
          url: 'https://rimi.lt/p/1',
          rawName: 'Viskis Lagavulin 16 YO 0,7 l',
          price: 89.99,
          inStock: true,
          isActive: true,
        },
      }),
    ]);
    renderAt('/product/680');
    expect(
      await screen.findByRole('button', { name: '✓ Following at Rimi', pressed: true }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Follow' })).toBeNull();
  });

  it('keeps a new follow when an older watchlist request finishes after it', async () => {
    mockProduct();
    const state = mockWatchlist();
    const { client } = renderAt('/product/680');
    const follow = await screen.findByRole('button', { name: 'Follow' });

    let release!: () => void;
    state.hold = new Promise((resolve) => (release = resolve));
    // A refetch (e.g. on window focus) starts before the follow, with the empty list.
    void client.refetchQueries({ queryKey: ['get', '/api/me/watchlist'] });
    await userEvent.click(follow);
    expect(await screen.findByRole('button', { name: '✓ Following' })).toBeInTheDocument();

    release();
    // Let the older GET land before checking it didn't put the empty list back.
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(screen.getByRole('button', { name: '✓ Following' })).toBeInTheDocument();
  });

  it('shows a product already on the watchlist as followed', async () => {
    mockProduct();
    mockWatchlist([watchItem({ id: 1, targetPrice: 75 })]);
    renderAt('/product/680');
    expect(await screen.findByRole('button', { name: '✓ Following' })).toBeInTheDocument();
    expect(screen.getByText('75,00 €')).toBeInTheDocument();
  });
});

function fetchCalls(): Request[] {
  return (globalThis.fetch as unknown as { mock: { calls: [Request][] } }).mock.calls
    .map(([r]) => r)
    .filter((r): r is Request => r instanceof Request);
}
