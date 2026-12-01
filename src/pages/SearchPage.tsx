import { keepPreviousData } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../api/client';
import { Pager } from '../components/Pager';
import { ProductCard } from '../components/ProductCard';
import { Empty, ErrorMessage, Loading } from '../components/QueryStatus';
import { useDebounced } from '../useDebounced';
import styles from './SearchPage.module.css';

const PAGE_SIZE = 20;

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const store = params.get('store') ?? '';
  const inStock = params.get('inStock') === '1';
  const page = Math.max(1, Number(params.get('page')) || 1);

  // Typing updates the box immediately; the URL (and the request) follow after a pause.
  const [text, setText] = useState(q);
  const debounced = useDebounced(text.trim(), 300);

  function update(changes: Record<string, string | null>) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  }

  useEffect(() => {
    if (debounced !== q) update({ q: debounced || null, page: null });
    // Only react to the debounced text; `q` changing from the URL must not loop back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const stores = api.useQuery('get', '/api/stores', {}, { staleTime: 10 * 60_000 });
  const results = api.useQuery(
    'get',
    '/api/products',
    {
      params: {
        query: {
          q: q || undefined,
          store: store || undefined,
          inStock: inStock || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
      },
    },
    { placeholderData: keepPreviousData },
  );

  return (
    <section>
      <h1 className="visually-hidden">Search</h1>
      <form className={styles.form} role="search" onSubmit={(e) => e.preventDefault()}>
        <input
          type="search"
          className={styles.search}
          placeholder="Search whisky, e.g. lagavulin 16"
          aria-label="Search whisky"
          value={text}
          onChange={(e) => setText(e.target.value)}
          enterKeyHint="search"
          autoComplete="off"
        />
        <div className={styles.filters}>
          <select
            aria-label="Store"
            value={store}
            onChange={(e) => update({ store: e.target.value || null, page: null })}
          >
            <option value="">All stores</option>
            {stores.data?.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => update({ inStock: e.target.checked ? '1' : null, page: null })}
            />
            In stock only
          </label>
        </div>
      </form>

      {results.isPending ? (
        <Loading />
      ) : results.isError ? (
        <ErrorMessage error={results.error} onRetry={() => results.refetch()} />
      ) : results.data.items.length === 0 ? (
        <Empty>{q ? `Nothing found for “${q}”.` : 'No products yet.'}</Empty>
      ) : (
        <>
          <p className={styles.count} aria-live="polite">
            {results.data.total === 1 ? '1 product' : `${results.data.total} products`}
          </p>
          <ul className={styles.list} aria-busy={results.isFetching}>
            {results.data.items.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          <Pager
            page={results.data.page}
            pageSize={results.data.pageSize}
            total={results.data.total}
            onPage={(p) => {
              update({ page: p > 1 ? String(p) : null });
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      )}
    </section>
  );
}
