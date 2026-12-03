import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { api, type Schemas } from '../api/client';
import { isNotFound } from '../api/errors';
import { PriceChart } from '../components/PriceChart';
import { ProductImage } from '../components/ProductImage';
import { Follow } from '../components/Follow';
import { ErrorMessage, InlineError, Loading } from '../components/QueryStatus';
import { formatAttributes, formatDate, formatDateTime, formatPrice } from '../format';
import { hasNoChanges, toStepData } from '../history';
import { listingKeys, type ListingKey } from '../listingKeys';
import styles from './ProductPage.module.css';

type Listing = Schemas['ListingDto'];

/** Active first, then in stock, then cheapest. */
function byAvailability(a: Listing, b: Listing) {
  return (
    Number(b.isActive) - Number(a.isActive) ||
    Number(b.inStock) - Number(a.inStock) ||
    (a.price ?? Infinity) - (b.price ?? Infinity)
  );
}

export function ProductPage() {
  const id = Number(useParams().id);
  const valid = Number.isInteger(id) && id > 0;
  const path = { params: { path: { id } } };

  const product = api.useQuery('get', '/api/products/{id}', path, { enabled: valid });
  const history = api.useQuery('get', '/api/products/{id}/history', path, { enabled: valid });
  const keys = useMemo(() => listingKeys(product.data?.listings ?? []), [product.data]);

  if (!valid || isNotFound(product.error)) {
    return (
      <section>
        <h1>Product not found</h1>
        <p>
          It may have been merged with the same bottle from another store.{' '}
          <Link to="/">Search for it</Link>
        </p>
      </section>
    );
  }
  if (product.isPending) return <Loading />;
  // The full error only when there is nothing to show; a failed background refetch keeps the page.
  if (!product.data) {
    return <ErrorMessage error={product.error} onRetry={() => product.refetch()} />;
  }

  const p = product.data;
  const attributes = formatAttributes(p);
  const listings = [...p.listings].sort(byAvailability);

  return (
    <article className={styles.page}>
      {product.isError && <InlineError error={product.error} onRetry={() => product.refetch()} />}
      <header className={styles.header}>
        <ProductImage src={p.imageUrl} size={96} />
        <div>
          <h1 className={styles.name}>{p.name}</h1>
          <p className={styles.meta}>{[p.brand, attributes].filter(Boolean).join(' · ')}</p>
          {p.lowestPrice != null && p.lowestPriceStore && (
            <p className={styles.lowest}>
              <strong>{formatPrice(p.lowestPrice)}</strong> at {p.lowestPriceStore.name}
              {!p.inStock && <span className={styles.out}> · out of stock everywhere</span>}
            </p>
          )}
          <Follow productId={p.id} listingIds={p.listings.map((l) => l.id)} />
        </div>
      </header>

      <section aria-labelledby="prices">
        <h2 id="prices">Shelf prices</h2>
        <ul className={styles.listings}>
          {listings.map((l) => (
            <li key={l.id} className={l.isActive ? undefined : styles.inactive}>
              <span className={styles.key} style={{ background: keys.get(l.id)?.color }} />
              <div className={styles.store}>
                <span className={styles.storeName}>{keys.get(l.id)?.label ?? l.store.name}</span>
                <span className={styles.status}>
                  {!l.isActive ? (
                    `No longer listed · last seen ${formatDate(l.lastSeenAt)}`
                  ) : (
                    <>
                      <span className={l.inStock ? undefined : styles.out}>
                        {l.inStock ? 'In stock' : 'Out of stock'}
                      </span>
                      {l.priceSince && <> · since {formatDate(l.priceSince)}</>}
                    </>
                  )}
                </span>
              </div>
              <strong className={styles.price}>
                {l.price != null ? formatPrice(l.price) : '–'}
              </strong>
              <a
                className={styles.open}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open at ${l.store.name}`}
                title={l.rawName}
              >
                ↗
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="history">
        <h2 id="history">Price history</h2>
        {history.isPending ? (
          <Loading />
        ) : !history.data ? (
          <ErrorMessage error={history.error} onRetry={() => history.refetch()} />
        ) : (
          <>
            {history.isError && (
              <InlineError error={history.error} onRetry={() => history.refetch()} />
            )}
            <HistoryView listings={history.data.listings} keys={keys} />
          </>
        )}
      </section>
    </article>
  );
}

function HistoryView({
  listings,
  keys,
}: {
  listings: Schemas['ListingHistory'][];
  keys: Map<number, ListingKey>;
}) {
  const withData = useMemo(() => listings.filter((l) => l.snapshots.length > 0), [listings]);
  const data = useMemo(() => toStepData(withData), [withData]);
  const colors = useMemo(
    () => data.series.map((s) => keys.get(s.listingId)?.color ?? 'var(--text-muted)'),
    [data, keys],
  );
  const labels = useMemo(
    () => data.series.map((s) => keys.get(s.listingId)?.label ?? s.store.name),
    [data, keys],
  );
  if (withData.length === 0) return <p className={styles.note}>No prices recorded yet.</p>;

  const firstSeen = Math.min(...withData.map((l) => Date.parse(l.snapshots[0]!.scrapedAt)));
  const rows = withData
    .flatMap((l) => l.snapshots.map((s, i) => ({ l, s, prev: l.snapshots[i - 1] })))
    .sort((a, b) => Date.parse(b.s.scrapedAt) - Date.parse(a.s.scrapedAt));

  return (
    <>
      {hasNoChanges(withData) && (
        <p className={styles.note}>
          No price changes since tracking started on {formatDate(new Date(firstSeen).toISOString())}
          .
        </p>
      )}
      <PriceChart data={data} colors={colors} labels={labels} />
      <details className={styles.table}>
        <summary>Show as table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Store</th>
              <th scope="col">Shelf price</th>
              <th scope="col">Stock</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ l, s, prev }) => (
              <tr key={`${l.listingId}-${s.scrapedAt}`}>
                <td>{formatDateTime(s.scrapedAt)}</td>
                <td>{keys.get(l.listingId)?.label ?? l.store.name}</td>
                <td className={styles.num}>
                  {formatPrice(s.price)}
                  {prev && prev.price !== s.price && (
                    <span className={styles.was}> (was {formatPrice(prev.price)})</span>
                  )}
                </td>
                <td>{s.inStock ? 'In stock' : 'Out of stock'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
