import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Schemas } from '../api/client';
import { mockApi } from '../test/api';
import { renderAt } from '../test/render';

const me: Schemas['MeDto'] = {
  displayName: 'Ona Petraitė',
  email: 'ona@example.com',
  avatarUrl: null,
};

const signedOut = () => ({ status: 401, body: { status: 401, title: 'Unauthorized' } });

function mockPages() {
  mockApi('/api/stores', []);
  mockApi('/api/products', { items: [], page: 1, pageSize: 20, total: 0 });
}

describe('sign-in', () => {
  it('offers sign-in when signed out, returning to the current page', async () => {
    mockPages();
    mockApi('/api/me', signedOut);
    renderAt('/?q=lagavulin');
    const link = await screen.findByRole('link', { name: 'Sign in' });
    expect(link).toHaveAttribute('href', '/api/auth/login?returnUrl=%2F%3Fq%3Dlagavulin');
    // 401 means signed out, not an error.
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the signed-in user and signs out with a JSON request', async () => {
    mockPages();
    let signedIn = true;
    mockApi('/api/me', () => (signedIn ? { body: me } : signedOut()));
    mockApi('/api/auth/logout', () => {
      signedIn = false;
      return { status: 204 };
    });
    renderAt('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Account: Ona Petraitė' }));
    expect(screen.getByText('ona@example.com')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    const logout = fetchCalls().find((r) => r.url.endsWith('/api/auth/logout'))!;
    expect(logout.method).toBe('POST');
    expect(logout.headers.get('Content-Type')).toBe('application/json');
  });

  it('closes the account menu with Escape', async () => {
    mockPages();
    mockApi('/api/me', me);
    renderAt('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Account: Ona Petraitė' }));
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
  });

  it('explains a failed sign-in and can dismiss it', async () => {
    mockPages();
    mockApi('/api/me', signedOut);
    const { router } = renderAt('/?signInError=1');
    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent('Sign-in didn’t complete');
    // "Try again" returns to the page without the error flag.
    expect(within(banner).getByRole('link', { name: 'Sign in with Google' })).toHaveAttribute(
      'href',
      '/api/auth/login?returnUrl=%2F',
    );
    await userEvent.click(within(banner).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks to sign in on signed-in pages', async () => {
    mockApi('/api/me', signedOut);
    renderAt('/watchlist');
    expect(await screen.findByText(/Sign in with Google to follow bottles/)).toBeInTheDocument();
  });

  it('shows the signed-in page once signed in', async () => {
    mockApi('/api/me', me);
    mockApi('/api/me/notifications', { items: [], page: 1, pageSize: 20, total: 0 });
    mockApi('/api/me/notifications/unread-count', { count: 0 });
    renderAt('/notifications');
    expect(await screen.findByText('No alerts yet.')).toBeInTheDocument();
    expect(screen.queryByText(/Sign in with Google to get alerts/)).toBeNull();
  });

  it('does not claim "signed out" when /api/me fails', async () => {
    mockApi('/api/me', () => ({ status: 503 }));
    renderAt('/watchlist');
    expect(await screen.findByRole('alert')).toHaveTextContent('The server is having trouble');
    expect(screen.queryByText(/Sign in with Google to follow/)).toBeNull();
  });
});

describe('sign-in unavailable', () => {
  it('says so on the page it came back to, without a retry', async () => {
    mockApi('/api/stores', []);
    mockApi('/api/me', signedOut);
    mockApi('/api/me/watchlist', signedOut);
    const { router } = renderAt('/watchlist?signInError=unavailable');
    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent('Sign-in isn’t available right now.');
    // Another try would end the same way: no retry in the banner, the header or the page.
    expect(within(banner).queryByRole('link')).toBeNull();
    expect(await screen.findByText(/Sign in with Google to follow bottles/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Sign in/ })).toBeNull();
    await userEvent.click(within(banner).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(router.state.location.pathname).toBe('/watchlist');
    // Dismissed: sign-in is offered again (the server may have been set up since).
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('ignores signInError values it doesn’t know', async () => {
    mockPages();
    mockApi('/api/me', signedOut);
    renderAt('/?signInError=other');
    await screen.findByRole('link', { name: 'Sign in' });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

/** The Request objects the client sent (requests in ../test/api only keeps URLs). */
function fetchCalls(): Request[] {
  return (globalThis.fetch as unknown as { mock: { calls: [Request][] } }).mock.calls
    .map(([r]) => r)
    .filter((r): r is Request => r instanceof Request);
}
