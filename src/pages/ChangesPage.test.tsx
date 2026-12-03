import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Schemas } from '../api/client';
import { mockApi, requests } from '../test/api';
import { renderAt } from '../test/render';

const stores: Schemas['StoreDto'][] = [
  { code: 'rimi', name: 'Rimi', baseUrl: 'https://rimi.lt', lastSuccessfulScrapeAt: null },
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const change = (over: Partial<Schemas['ChangeDto']>): Schemas['ChangeDto'] => ({
  kind: 'priceChange',
  at: hoursAgo(0),
  listingId: 1,
  productId: 7,
  productName: 'Lagavulin 16',
  listingName: 'Viskis Lagavulin 16 YO 0,7 l',
  store: { code: 'rimi', name: 'Rimi' },
  previousPrice: 32.99,
  price: 29.95,
  previousInStock: true,
  inStock: true,
  volumeMl: 700,
  ...over,
});

function page(items: Schemas['ChangeDto'][], total = items.length) {
  return { items, page: 1, pageSize: 30, total };
}

function changeRequests() {
  return requests.filter((u) => u.pathname === '/api/changes');
}

const today = hoursAgo(0);
/** Local noon of the previous calendar day: "24 hours ago" is still today on a 25-hour DST day. */
const yesterday = (() => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12).toISOString();
})();

afterEach(() => {
  vi.useRealTimers();
});

describe('ChangesPage', () => {
  it('shows price changes by default, grouped by day, as shelf prices only', async () => {
    mockApi('/api/stores', stores);
    mockApi(
      '/api/changes',
      page([
        change({ at: today }),
        change({
          at: yesterday,
          listingId: 2,
          productName: 'Talisker 10',
          price: 41.5,
          previousPrice: 39.99,
        }),
      ]),
    );
    renderAt('/changes');

    const down = await screen.findByRole('img', {
      name: /Price went down from 32,99\s€ to 29,95\s€/,
    });
    expect(
      screen.getByRole('img', { name: /Price went up from 39,99\s€ to 41,50\s€/ }),
    ).toBeVisible();
    expect(changeRequests()[0]?.searchParams.get('kind')).toBe('priceChange');
    expect(changeRequests()[0]?.searchParams.get('since')).toBeNull();
    expect(screen.getByText('2 price changes in the last 7 days')).toBeInTheDocument();

    const todayGroup = screen.getByRole('region', { name: 'Today' });
    expect(within(todayGroup).getByRole('link', { name: 'Lagavulin 16' })).toHaveAttribute(
      'href',
      '/product/7',
    );
    expect(todayGroup).toContainElement(down);
    expect(
      within(screen.getByRole('region', { name: 'Yesterday' })).getByText('Talisker 10'),
    ).toBeVisible();
    // No discount-style presentation.
    expect(document.body.textContent).not.toMatch(/%|−|sale|discount/i);
  });

  it('shows each listing’s size next to its price, when known', async () => {
    mockApi('/api/stores', stores);
    mockApi(
      '/api/changes',
      page([
        change({ at: today }),
        change({ at: today, listingId: 2, volumeMl: 1000, price: 42, previousPrice: 44 }),
        change({ at: today, listingId: 3, volumeMl: null }),
      ]),
    );
    renderAt('/changes');
    const rows = await screen.findAllByRole('listitem');
    expect(within(rows[0]!).getByText('700 ml')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('1 l')).toBeInTheDocument();
    expect(within(rows[2]!).queryByText(/^[\d,]+ (ml|l)$/)).toBeNull();
  });

  it('shows every kind of change under All', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/changes', (url) => ({
      body: page(
        url.searchParams.get('kind')
          ? []
          : [
              change({
                kind: 'stockChange',
                previousInStock: true,
                inStock: false,
                previousPrice: 29.95,
              }),
              change({ kind: 'new', listingId: 3, previousPrice: null, previousInStock: null }),
              change({
                // As the API sends it: the last shelf price in previousPrice, price null.
                kind: 'gone',
                listingId: 4,
                productId: null,
                productName: null,
                listingName: 'Viskis X',
                previousPrice: 34.99,
                price: null,
                previousInStock: true,
                inStock: null,
              }),
            ],
      ),
    }));
    const { router } = renderAt('/changes');
    await userEvent.click(await screen.findByRole('radio', { name: 'All' }));

    expect(await screen.findByText('Out of stock')).toBeInTheDocument();
    expect(screen.getByText('New listing')).toBeInTheDocument();
    expect(screen.getByText('No longer listed')).toBeInTheDocument();
    expect(screen.getByText(/^34,99\s€$/)).toBeInTheDocument();
    // Not matched to a product yet: shown, but not a link.
    expect(screen.getByText('Viskis X')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Viskis X' })).toBeNull();
    expect(router.state.location.search).toBe('?kind=all');
    expect(changeRequests().at(-1)?.searchParams.get('kind')).toBeNull();
  });

  it('keeps the 90-day period inside the API window', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/changes', page([change({})]));
    renderAt('/changes?days=90');
    await screen.findByText('1 price change in the last 90 days');
    const since = Date.parse(changeRequests()[0]!.searchParams.get('since')!);
    const limit = Date.now() - 90 * 86_400_000;
    expect(since).toBeGreaterThan(limit + 60_000);
    expect(since).toBeLessThan(limit + 10 * 60_000);
  });

  it('computes since per request, so a refetch in a long-open tab moves forward', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    mockApi('/api/stores', stores);
    mockApi('/api/changes', page([change({})]));
    const { client } = renderAt('/changes?days=1');
    await screen.findByText('1 price change in the last 24 hours');
    const first = Date.parse(changeRequests()[0]!.searchParams.get('since')!);

    vi.setSystemTime(Date.now() + 5 * 3_600_000);
    await act(() => client.refetchQueries({ queryKey: ['get', '/api/changes'] }));
    const second = Date.parse(changeRequests().at(-1)!.searchParams.get('since')!);
    expect(second - first).toBeGreaterThanOrEqual(5 * 3_600_000);
  });

  it('sends the period as since, and the store filter', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/changes', page([change({})]));
    renderAt('/changes?days=30&store=rimi');
    await screen.findByText('1 price change in the last 30 days at Rimi');
    const query = changeRequests()[0]!.searchParams;
    expect(query.get('store')).toBe('rimi');
    const since = Date.parse(query.get('since')!);
    expect(Math.abs(Date.now() - 30 * 86_400_000 - since)).toBeLessThan(60_000);
  });

  it('offers a longer period when nothing changed', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/changes', (url) => ({
      body: page(url.searchParams.get('since') ? [change({})] : []),
    }));
    const { router } = renderAt('/changes');
    expect(await screen.findByText(/No price changes in the last 7 days\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show the last 30 days' }));
    await waitFor(() => expect(router.state.location.search).toBe('?days=30'));
    expect(await screen.findByRole('link', { name: 'Lagavulin 16' })).toBeInTheDocument();
  });

  it('ignores an unknown kind or period in the URL', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/changes', page([]));
    renderAt('/changes?kind=bogus&days=5');
    await screen.findByText(/No price changes in the last 7 days/);
    expect(changeRequests()[0]?.searchParams.get('kind')).toBe('priceChange');
    expect(changeRequests()[0]?.searchParams.get('since')).toBeNull();
  });
});
