import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockApi } from './test/api';
import { renderAt } from './test/render';

const empty = { items: [], page: 1, pageSize: 20, total: 0 };

describe('app shell', () => {
  it('starts on search', () => {
    mockApi('/api/products', empty);
    mockApi('/api/stores', []);
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Search' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('aria-current', 'page');
  });

  it('switches pages from the nav', async () => {
    mockApi('/api/products', empty);
    mockApi('/api/stores', []);
    renderAt('/');
    await userEvent.click(screen.getByRole('link', { name: 'Changes' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Recent changes' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Watchlist' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Watchlist' })).toBeInTheDocument();
  });

  it('routes /product/:id to the product page', async () => {
    // No mock for product 42: the API's 404 shows the product page's not-found state.
    renderAt('/product/42');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Product not found' }),
    ).toBeInTheDocument();
  });

  it('shows not found for unknown paths', () => {
    renderAt('/nope');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });
});
