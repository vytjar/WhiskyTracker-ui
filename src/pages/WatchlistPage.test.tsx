import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockApi } from '../test/api';
import { renderAt } from '../test/render';
import { me, mockWatchlist, summary, watchItem } from '../test/watchlist';

const signedOut = () => ({ status: 401, body: { status: 401, title: 'Unauthorized' } });

describe('WatchlistPage', () => {
  it('asks to sign in when signed out', async () => {
    mockApi('/api/me', signedOut);
    renderAt('/watchlist');
    expect(await screen.findByText(/Sign in with Google to follow bottles/)).toBeInTheDocument();
  });

  it('offers sign-in again when the session has expired', async () => {
    let signedIn = true;
    mockApi('/api/me', () => (signedIn ? { body: me } : signedOut()));
    mockApi('/api/me/watchlist', () => {
      signedIn = false;
      return signedOut();
    });
    renderAt('/watchlist');
    expect(await screen.findByText(/Sign in with Google to follow bottles/)).toBeInTheDocument();
  });

  it('shows how to follow when the list is empty', async () => {
    mockWatchlist();
    renderAt('/watchlist');
    expect(await screen.findByText('You’re not following any bottles yet.')).toBeInTheDocument();
  });

  it('lists followed bottles with their shelf price and alert price', async () => {
    mockWatchlist([
      watchItem({ id: 1, targetPrice: 90, createdAt: '2026-11-01T10:00:00Z' }),
      watchItem({
        id: 2,
        productId: null,
        listingId: 9,
        createdAt: '2026-11-20T10:00:00Z',
        product: summary({ id: 700, name: 'Talisker 10 YO' }),
        listing: {
          id: 9,
          store: { code: 'rimi', name: 'Rimi' },
          url: 'https://rimi.lt/p/9',
          rawName: 'Talisker 10',
          price: 39.99,
          inStock: false,
          isActive: true,
        },
      }),
    ]);
    renderAt('/watchlist');

    const rows = await screen.findAllByRole('listitem');
    // Newest first.
    expect(within(rows[0]!).getByRole('link', { name: 'Talisker 10 YO' })).toHaveAttribute(
      'href',
      '/product/700',
    );
    expect(within(rows[0]!).getByText('Rimi only · out of stock')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('39,99 €')).toBeInTheDocument();
    expect(
      within(rows[0]!).getByRole('button', { name: 'Set an alert price' }),
    ).toBeInTheDocument();

    expect(within(rows[1]!).getByText('Lowest at Drinkas · 3 stores')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('86,29 €')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('90,00 €')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('At or below your price')).toBeInTheDocument();
  });

  it('changes and removes the alert price', async () => {
    const state = mockWatchlist([watchItem({ id: 1, targetPrice: 90 })]);
    renderAt('/watchlist');

    await userEvent.click(await screen.findByRole('button', { name: 'Change' }));
    const input = screen.getByLabelText('Alert when the shelf price is at or below');
    expect(input).toHaveValue('90,00');
    await userEvent.clear(input);
    await userEvent.type(input, '79,5');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('79,50 €')).toBeInTheDocument();
    expect(state.items[0]!.targetPrice).toBe(79.5);
    // 86,29 € is above 79,50 €.
    expect(screen.queryByText('At or below your price')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Change' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove alert price' }));
    expect(await screen.findByRole('button', { name: 'Set an alert price' })).toBeInTheDocument();
    expect(state.items[0]!.targetPrice).toBeNull();
  });

  it('says what is wrong with a target before sending it', async () => {
    const state = mockWatchlist([watchItem({ id: 1 })]);
    renderAt('/watchlist');
    await userEvent.click(await screen.findByRole('button', { name: 'Set an alert price' }));
    await userEvent.type(screen.getByLabelText(/at or below/), 'cheap');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a price in euros, e.g. 79,99.');
    expect(state.items[0]!.targetPrice).toBeNull();
  });

  it('unfollows', async () => {
    const state = mockWatchlist([watchItem({ id: 1 })]);
    renderAt('/watchlist');
    await userEvent.click(await screen.findByRole('button', { name: 'Unfollow Lagavulin 16 YO' }));
    expect(await screen.findByText('You’re not following any bottles yet.')).toBeInTheDocument();
    expect(state.items).toEqual([]);
  });
});
