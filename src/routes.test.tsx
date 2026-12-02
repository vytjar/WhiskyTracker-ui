import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter, type RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createQueryClient } from './queryClient';
import { routes } from './routes';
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
    mockApi('/api/me', () => ({ status: 401, body: { status: 401, title: 'Unauthorized' } }));
    renderAt('/');
    await userEvent.click(screen.getByRole('link', { name: 'Changes' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Recent changes' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Watchlist' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Watchlist' })).toBeInTheDocument();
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

  it('keeps the shell and offers a reload when a lazy page fails to load', async () => {
    renderWithProductLazy(() =>
      Promise.reject(new TypeError('Failed to fetch dynamically imported module: /ProductPage.js')),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'This page couldn’t load' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('keeps the nav visible while a deep-linked lazy page loads', async () => {
    renderWithProductLazy(() => new Promise(() => {}));
    expect(await screen.findByRole('status')).toHaveTextContent('Loading');
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });
});

/** The real route tree, with the product route's code loading replaced. */
function renderWithProductLazy(lazy: () => Promise<never>) {
  const swap = (rs: RouteObject[]): RouteObject[] =>
    rs.map((r) =>
      r.path === 'product/:id'
        ? ({ ...r, lazy } as RouteObject)
        : ({ ...r, children: r.children && swap(r.children) } as RouteObject),
    );
  const router = createMemoryRouter(swap(routes), { initialEntries: ['/product/42'] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}
