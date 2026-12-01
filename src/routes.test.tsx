import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createQueryClient } from './queryClient';
import { routes } from './routes';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('app shell', () => {
  it('starts on search', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Search' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('aria-current', 'page');
  });

  it('switches pages from the nav', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('link', { name: 'Changes' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Recent changes' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Watchlist' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Watchlist' })).toBeInTheDocument();
  });

  it('shows the product id from the URL', () => {
    renderAt('/product/42');
    expect(screen.getByRole('heading', { level: 1, name: 'Product 42' })).toBeInTheDocument();
  });

  it('shows not found for unknown paths', () => {
    renderAt('/nope');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });
});
