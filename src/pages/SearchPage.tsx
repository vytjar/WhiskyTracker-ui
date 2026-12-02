import { keepPreviousData } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../api/client';
import { Pager } from '../components/Pager';
import { ProductCard } from '../components/ProductCard';
import { Empty, ErrorMessage, InlineError, Loading } from '../components/QueryStatus';
import { useDebounced } from '../useDebounced';
import styles from './SearchPage.module.css';

const PAGE_SIZE = 20;
// The API rejects pages outside 1..10,000 with a 400.
const MAX_PAGE = 10_000;

/** A positive integer page from the URL; anything else is page 1. */
function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1;
}

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const store = params.get('store') ?? '';
  const inStock = params.get('inStock') === '1';
  const page = parsePage(params.get('page'));

  // Typing updates the box immediately; the URL (and the request) follow after a pause.
  const [text, setText] = useState(q);
  const debounced = useDebounced(text.trim(), 300);

  // The URL can also change on its own (nav link to "/", back/forward): then the box follows it.
  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) {
    setLastQ(q);
    if (q !== debounced) setText(q);
  }

  /**
   * Typing replaces the history entry (one per keystroke would be noise); paging and filters push,
   * so Back walks through them.
   */
  function update(changes: Record<string, string | null>, { push = false } = {}) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: !push },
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
            onChange={(e) => update({ store: e.target.value || null, page: null }, { push: true })}
            aria-describedby={stores.isError ? 'stores-error' : undefined}
          >
            <option value="">All stores</option>
            {/* Keep an unknown or not-yet-loaded ?store= visible rather than showing "All stores". */}
            {store && !stores.data?.some((s) => s.code === store) && (
              <option value={store}>{store}</option>
            )}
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
              onChange={(e) =>
                update({ inStock: e.target.checked ? '1' : null, page: null }, { push: true })
              }
            />
            In stock only
          </label>
          {stores.isError && (
            <p id="stores-error" className={styles.hint}>
              Store list unavailable.{' '}
              <button type="button" className="link-button" onClick={() => stores.refetch()}>
                Retry
              </button>
            </p>
          )}
        </div>
      </form>

      {results.isPending ? (
        <Loading />
      ) : !results.data ? (
        // Only when there is nothing to show: a failed background refetch keeps the loaded list.
        <ErrorMessage error={results.error} onRetry={() => results.refetch()} />
      ) : results.data.items.length === 0 && results.data.total > 0 ? (
        <Empty>
          This page is past the end of the results.{' '}
          <button type="button" className="button" onClick={() => update({ page: null })}>
            Back to page 1
          </button>
        </Empty>
      ) : results.data.items.length === 0 ? (
        <Empty>
          {q
            ? `Nothing found for “${q}”.`
            : store || inStock
              ? 'No products match these filters.'
              : 'No products yet.'}
        </Empty>
      ) : (
        <>
          {results.isError && (
            <InlineError error={results.error} onRetry={() => results.refetch()} />
          )}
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
              update({ page: p > 1 ? String(p) : null }, { push: true });
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      )}
    </section>
  );
}
