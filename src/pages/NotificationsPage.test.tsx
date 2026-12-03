import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Schemas } from '../api/client';
import { mockApi, requests } from '../test/api';
import { renderAt } from '../test/render';
import { me } from '../test/watchlist';
import { unreadCountKey } from '../notifications';

type Alert = Schemas['NotificationDto'];

const now = new Date().toISOString();

const alert = (over: Partial<Alert>): Alert => ({
  id: 1,
  kind: 'priceDrop',
  at: now,
  readAt: null,
  listingId: 3,
  productId: 680,
  productName: 'Lagavulin 16 YO',
  listingName: 'Viskis Lagavulin 16 YO 0,7 l',
  store: { code: 'rimi', name: 'Rimi' },
  url: 'https://rimi.lt/p/3',
  previousPrice: 89.99,
  price: 84.99,
  previousInStock: true,
  inStock: true,
  targetPrice: null,
  volumeMl: 700,
  ...over,
});

const many = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    alert({
      id: i + 1,
      productName: `Bottle ${i + 1}`,
      at: new Date(Date.now() - i * 60_000).toISOString(),
    }),
  );

const signedOut = () => ({ status: 401, body: { status: 401, title: 'Unauthorized' } });

/** A signed-in user's alerts behind the four notification endpoints, like the API. */
function mockAlerts(initial: Alert[]) {
  const state = {
    items: [...initial],
    /** A page whose response waits for this promise (answering with the list as it was). */
    holds: new Map<number, Promise<void>>(),
  };
  mockApi('/api/me', me);
  mockApi('/api/me/notifications', async (url) => {
    const unreadOnly = url.searchParams.get('unreadOnly') === 'true';
    const page = Number(url.searchParams.get('page') ?? 1);
    const pageSize = Number(url.searchParams.get('pageSize') ?? 20);
    const all = state.items.filter((n) => !unreadOnly || n.readAt == null);
    const items = all.slice((page - 1) * pageSize, page * pageSize);
    const hold = state.holds.get(page);
    if (hold) await hold;
    return { body: { items, page, pageSize, total: all.length } };
  });
  mockApi('/api/me/notifications/unread-count', () => ({
    body: { count: state.items.filter((n) => n.readAt == null).length },
  }));
  mockApi('/api/me/notifications/read-all', () => {
    state.items = state.items.map((n) => ({ ...n, readAt: n.readAt ?? now }));
    return { status: 204 };
  });
  for (const n of initial) {
    mockApi(`/api/me/notifications/${n.id}/read`, () => {
      state.items = state.items.map((i) => (i.id === n.id ? { ...i, readAt: i.readAt ?? now } : i));
      return { status: 204 };
    });
  }
  return state;
}

describe('NotificationsPage', () => {
  it('asks to sign in when signed out', async () => {
    mockApi('/api/me', signedOut);
    renderAt('/notifications');
    expect(await screen.findByText(/Sign in with Google to get alerts/)).toBeInTheDocument();
  });

  it('says how alerts come when there are none', async () => {
    mockAlerts([]);
    renderAt('/notifications');
    expect(await screen.findByText('No alerts yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'watchlist' })).toHaveAttribute('href', '/watchlist');
  });

  it('shows each kind as shelf prices and stock only', async () => {
    mockAlerts([
      alert({ id: 1, kind: 'targetReached', targetPrice: 85 }),
      alert({
        id: 2,
        kind: 'priceRise',
        previousPrice: 39.99,
        price: 41.5,
        productName: 'Talisker 10',
      }),
      alert({ id: 3, kind: 'priceDrop' }),
      alert({ id: 4, kind: 'backInStock', price: 30, volumeMl: null }),
      alert({ id: 5, kind: 'outOfStock', price: 30, inStock: false }),
    ]);
    renderAt('/notifications');
    const rows = await screen.findAllByRole('listitem');
    expect(rows).toHaveLength(5);

    expect(rows[0]).toHaveTextContent(/At or below your 85,00\s€/);
    expect(rows[0]).toHaveTextContent(/84,99\s€/);
    expect(
      within(rows[1]!).getByRole('img', { name: /Price went up from 39,99\s€ to 41,50\s€/ }),
    ).toBeInTheDocument();
    expect(
      within(rows[2]!).getByRole('img', { name: /Price went down from 89,99\s€ to 84,99\s€/ }),
    ).toBeInTheDocument();
    expect(rows[3]).toHaveTextContent('Back in stock');
    expect(rows[4]).toHaveTextContent('Out of stock');

    // Store, size and time; no size when unknown.
    expect(within(rows[0]!).getByText(/^Rimi · 700 ml · Today \d/)).toBeInTheDocument();
    expect(within(rows[3]!).getByText(/^Rimi · Today \d/)).toBeInTheDocument();
    expect(within(rows[0]!).getByRole('link', { name: 'Lagavulin 16 YO' })).toHaveAttribute(
      'href',
      '/product/680',
    );
    // No discount-style presentation. Rows only: the page's run-together text has "AlertsAlerts".
    for (const row of rows) expect(row.textContent).not.toMatch(/%|−|\bsale\b|discount/i);
  });

  it('shows the unread count on the Alerts tab', async () => {
    mockAlerts([alert({ id: 1 }), alert({ id: 2 }), alert({ id: 3, readAt: now })]);
    mockApi('/api/stores', []);
    mockApi('/api/products', { items: [], page: 1, pageSize: 20, total: 0 });
    renderAt('/');
    expect(await screen.findByRole('link', { name: 'Alerts, 2 unread' })).toBeInTheDocument();
  });

  it('marks one alert read, keeping it in place', async () => {
    const state = mockAlerts([alert({ id: 1 }), alert({ id: 2, productName: 'Talisker 10' })]);
    renderAt('/notifications?unread=1');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Mark read: Lagavulin 16 YO' }),
    );

    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Alerts, 1 unread' })).toBeInTheDocument(),
    );
    expect(state.items.find((n) => n.id === 1)!.readAt).not.toBeNull();
    // Still listed under Unread until the list is next loaded, so nothing jumps away.
    expect(screen.getByText('Lagavulin 16 YO')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark read: Lagavulin 16 YO' })).toBeNull();
  });

  it('marks an alert read when its bottle is opened', async () => {
    const state = mockAlerts([alert({ id: 1 })]);
    mockApi('/api/products/680', { status: 404, body: { status: 404 } });
    renderAt('/notifications');
    await userEvent.click(await screen.findByRole('link', { name: 'Lagavulin 16 YO' }));
    await waitFor(() => expect(state.items[0]!.readAt).not.toBeNull());
  });

  it('marks all read', async () => {
    const state = mockAlerts([alert({ id: 1 }), alert({ id: 2 })]);
    renderAt('/notifications');
    await userEvent.click(await screen.findByRole('button', { name: 'Mark all read' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull());
    expect(state.items.every((n) => n.readAt != null)).toBe(true);
    expect(screen.queryByRole('button', { name: /^Mark read/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Alerts' })).toBeInTheDocument();
  });

  it('filters to unread alerts through the URL', async () => {
    mockAlerts([alert({ id: 1, readAt: now })]);
    const { router } = renderAt('/notifications');
    await screen.findByRole('listitem');
    await userEvent.click(screen.getByRole('radio', { name: 'Unread' }));
    expect(await screen.findByText('No unread alerts.')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?unread=1');
    expect(
      requests.some(
        (u) =>
          u.pathname === '/api/me/notifications' && u.searchParams.get('unreadOnly') === 'true',
      ),
    ).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(await screen.findByRole('listitem')).toBeInTheDocument();
  });

  it('keeps loading the next page when an alert is marked read meanwhile', async () => {
    const state = mockAlerts(many(25));
    const { router } = renderAt('/notifications');
    await screen.findByText('Bottle 1');

    let release!: () => void;
    state.holds.set(2, new Promise((resolve) => (release = resolve)));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    // Page 1's rows stay on screen while page 2 loads; read one of them.
    await userEvent.click(screen.getByRole('button', { name: 'Mark read: Bottle 1' }));
    await waitFor(() => expect(state.items[0]!.readAt).not.toBeNull());
    release();

    expect(await screen.findByText('Bottle 21')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?page=2');
    expect(screen.queryByText('Bottle 1')).toBeNull();
  });

  it('under Unread, starts again from page 1 after alerts were read, so none are skipped', async () => {
    mockAlerts(many(25));
    const { router } = renderAt('/notifications?unread=1');
    await userEvent.click(await screen.findByRole('button', { name: 'Mark read: Bottle 1' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Mark read: Bottle 1' })).toBeNull(),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    // Page 1 again, now Bottle 2 to 21: Bottle 21 would have been skipped on page 2.
    expect(await screen.findByText('Bottle 21')).toBeInTheDocument();
    expect(screen.queryByText('Bottle 1')).toBeNull();
    expect(router.state.location.search).toBe('?unread=1');
  });

  it('hides the unread count once the session has ended', async () => {
    mockAlerts([alert({ id: 1 }), alert({ id: 2 })]);
    mockApi('/api/stores', []);
    mockApi('/api/products', { items: [], page: 1, pageSize: 20, total: 0 });
    const { client } = renderAt('/');
    await screen.findByRole('link', { name: 'Alerts, 2 unread' });
    // What a 401 re-check of /api/me leaves behind.
    act(() => client.setQueryData(['get', '/api/me'], null));
    expect(await screen.findByRole('link', { name: 'Alerts' })).toBeInTheDocument();
    expect(screen.queryByText('2')).toBeNull();
  });

  it('offers Mark all read from the list when the count is unavailable', async () => {
    mockAlerts([alert({ id: 1 })]);
    mockApi('/api/me/notifications/unread-count', () => ({ status: 502 }));
    renderAt('/notifications');
    expect(await screen.findByRole('button', { name: 'Mark all read' })).toBeInTheDocument();
  });

  it('keeps focus on the Unread chip when the count changes', async () => {
    const state = mockAlerts([alert({ id: 1 }), alert({ id: 2 })]);
    const { client } = renderAt('/notifications');
    await userEvent.click(await screen.findByRole('radio', { name: 'Unread (2)' }));
    state.items[0] = { ...state.items[0]!, readAt: now };
    await act(() => client.refetchQueries({ queryKey: unreadCountKey }));
    expect(await screen.findByRole('radio', { name: 'Unread (1)' })).toHaveFocus();
  });

  it('sends one mark-read for an alert, however often it is opened', async () => {
    mockAlerts([alert({ id: 1 })]);
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    let posts = 0;
    mockApi('/api/me/notifications/1/read', async () => {
      posts++;
      await held;
      return { status: 204 };
    });
    renderAt('/notifications');
    const store = await screen.findByRole('link', { name: 'Open at Rimi ↗' });
    await userEvent.click(store);
    await userEvent.click(store);
    release();
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Mark read/ })).toBeNull());
    expect(posts).toBe(1);
  });

  it('offers sign-in again when the session has expired', async () => {
    let signedIn = true;
    mockApi('/api/me', () => (signedIn ? { body: me } : signedOut()));
    mockApi('/api/me/notifications/unread-count', signedOut);
    mockApi('/api/me/notifications', () => {
      signedIn = false;
      return signedOut();
    });
    renderAt('/notifications');
    expect(await screen.findByText(/Sign in with Google to get alerts/)).toBeInTheDocument();
  });
});
