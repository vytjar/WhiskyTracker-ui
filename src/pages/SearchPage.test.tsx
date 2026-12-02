import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Schemas } from '../api/client';
import { mockApi, requests } from '../test/api';
import { renderAt } from '../test/render';

const stores: Schemas['StoreDto'][] = [
  { code: 'barbora', name: 'Barbora', baseUrl: 'https://barbora.lt', lastSuccessfulScrapeAt: null },
  { code: 'rimi', name: 'Rimi', baseUrl: 'https://rimi.lt', lastSuccessfulScrapeAt: null },
];

const lagavulin: Schemas['ProductSummary'] = {
  id: 7,
  name: 'Lagavulin 16',
  brand: 'Lagavulin',
  ageYears: 16,
  volumeMl: 700,
  abv: 43,
  imageUrl: null,
  lowestPrice: 79.99,
  lowestPriceStore: { code: 'rimi', name: 'Rimi' },
  storeCount: 3,
  inStock: true,
};

function page(items: Schemas['ProductSummary'][], total = items.length) {
  return { items, page: 1, pageSize: 20, total };
}

function productRequests() {
  return requests.filter((u) => u.pathname === '/api/products');
}

describe('SearchPage', () => {
  it('lists products with their lowest shelf price', async () => {
    mockApi('/api/stores', stores);
    mockApi(
      '/api/products',
      page([lagavulin, { ...lagavulin, id: 8, name: 'Talisker 10', inStock: false }]),
    );
    renderAt('/');

    const link = await screen.findByRole('link', { name: /Lagavulin 16/ });
    expect(link).toHaveAttribute('href', '/product/7');
    expect(link).toHaveTextContent('16 yo · 700 ml · 43%');
    expect(link).toHaveTextContent('3 stores');
    expect(link).toHaveTextContent(/79,99\s€/);
    expect(link).toHaveTextContent('Rimi');
    expect(screen.getByRole('link', { name: /Talisker 10/ })).toHaveTextContent('out of stock');
    expect(screen.getByText('2 products')).toBeInTheDocument();
  });

  it('sends the typed query, store and stock filter to the API', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', (url) => ({
      body: page(url.searchParams.get('q') ? [lagavulin] : []),
    }));
    renderAt('/');

    await userEvent.type(screen.getByRole('searchbox'), 'lagavulin');
    await screen.findByRole('link', { name: /Lagavulin 16/ });
    expect(productRequests().at(-1)?.searchParams.get('q')).toBe('lagavulin');

    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Store' }), 'rimi');
    await userEvent.click(screen.getByRole('checkbox', { name: 'In stock only' }));
    await waitFor(() => {
      const last = productRequests().at(-1)!.searchParams;
      expect(last.get('store')).toBe('rimi');
      expect(last.get('inStock')).toBe('true');
      expect(last.get('q')).toBe('lagavulin');
    });
  });

  it('reads the search from the URL', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', page([]));
    renderAt('/?q=ardbeg&page=2');
    expect(screen.getByRole('searchbox')).toHaveValue('ardbeg');
    expect(await screen.findByText('Nothing found for “ardbeg”.')).toBeInTheDocument();
    expect(productRequests()[0]?.searchParams.get('page')).toBe('2');
  });

  it('shows an error with retry', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', () => ({ status: 400, body: { status: 400, title: 'Bad query' } }));
    renderAt('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Bad query');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('shows an error, not a blank page, when the proxy answers with an empty body', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', () => ({ status: 502 }));
    renderAt('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('The server is having trouble');
  });

  it('clears the box when the URL loses the query (nav link to search)', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', page([lagavulin]));
    renderAt('/?q=lagavulin');
    expect(screen.getByRole('searchbox')).toHaveValue('lagavulin');
    await userEvent.click(screen.getByRole('link', { name: 'Search' }));
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue(''));
    await waitFor(() => expect(productRequests().at(-1)?.searchParams.get('q')).toBeNull());
  });

  it('offers a way back from a page past the end', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', (url) =>
      url.searchParams.get('page') === '1'
        ? { body: page([lagavulin], 30) }
        : { body: { items: [], page: 5, pageSize: 20, total: 30 } },
    );
    renderAt('/?page=5');
    await userEvent.click(await screen.findByRole('button', { name: 'Back to page 1' }));
    expect(await screen.findByRole('link', { name: /Lagavulin 16/ })).toBeInTheDocument();
  });

  it('ignores a page that is not a positive integer', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', page([]));
    renderAt('/?page=2.5&q=%20ardbeg%20');
    await screen.findByText('Nothing found for “ardbeg”.');
    expect(productRequests()[0]?.searchParams.get('page')).toBe('1');
    expect(productRequests()).toHaveLength(1);
  });

  it('keeps an unknown store filter visible in the select', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', page([]));
    renderAt('/?store=gone');
    expect(await screen.findByRole('combobox', { name: 'Store' })).toHaveDisplayValue('gone');
  });

  it('keeps loaded results when a background refetch fails', async () => {
    let fail = false;
    mockApi('/api/stores', stores);
    mockApi('/api/products', () => (fail ? { status: 502 } : { body: page([lagavulin]) }));
    const { client } = renderAt('/');
    await screen.findByRole('link', { name: /Lagavulin 16/ });

    fail = true;
    await act(() => client.refetchQueries());
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't refresh");
    expect(screen.getByRole('link', { name: /Lagavulin 16/ })).toBeInTheDocument();

    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('blames the filters, not the catalogue, when a filtered search is empty', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', page([]));
    renderAt('/?store=rimi&inStock=1');
    expect(await screen.findByText('No products match these filters.')).toBeInTheDocument();
  });

  it('adds paging to history, so Back returns to the previous page', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', (url) => ({
      body: { ...page([lagavulin], 60), page: Number(url.searchParams.get('page')) },
    }));
    const { router } = renderAt('/');
    await screen.findByRole('link', { name: /Lagavulin 16/ });
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(router.state.location.search).toBe('?page=2'));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(router.state.location.search).toBe('?page=3'));
    await act(() => router.navigate(-1));
    expect(router.state.location.search).toBe('?page=2');
  });

  it('says when the store list could not be loaded', async () => {
    mockApi('/api/stores', () => ({ status: 503 }));
    mockApi('/api/products', page([lagavulin]));
    renderAt('/');
    expect(await screen.findByText(/Store list unavailable/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('does not retry a rejected query', async () => {
    mockApi('/api/stores', stores);
    mockApi('/api/products', () => ({ status: 400, body: { title: 'Bad query' } }));
    renderAt('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Bad query');
    expect(productRequests()).toHaveLength(1);
  });
});
