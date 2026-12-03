import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { api, fetchClient, type Schemas } from '../api/client';
import { Pager } from '../components/Pager';
import { Empty, ErrorMessage, InlineError, Loading } from '../components/QueryStatus';
import { formatDate, formatPrice, formatTime, formatVolume } from '../format';
import { parsePage } from '../paging';
import styles from './ChangesPage.module.css';

type Change = Schemas['ChangeDto'];
type Kind = Schemas['ChangeKind'];

const PAGE_SIZE = 30;

/** Price changes are the point of the app, so they're the default; "all" is opt-in. */
const kinds: { value: Kind | 'all'; label: string; noun: [string, string] }[] = [
  { value: 'priceChange', label: 'Prices', noun: ['price change', 'price changes'] },
  { value: 'stockChange', label: 'Stock', noun: ['stock change', 'stock changes'] },
  { value: 'new', label: 'New', noun: ['new listing', 'new listings'] },
  { value: 'gone', label: 'Gone', noun: ['listing gone', 'listings gone'] },
  { value: 'all', label: 'All', noun: ['change', 'changes'] },
];

const periods = [
  { days: 1, label: '24 hours' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
] as const;
const DEFAULT_DAYS = 7;
const MAX_DAYS = 90; // the API rejects a `since` further back than this

/**
 * `since` for a period, computed when the request is sent (not when the page opened), so an
 * open tab's "last 24 hours" keeps moving. The widest period stays a few minutes inside the
 * API's window: the server's clock has moved on by the time the request arrives, and phone
 * clocks drift.
 */
function sinceFor(days: number, now = Date.now()): string | undefined {
  if (days === DEFAULT_DAYS) return undefined; // the API's own default, on the server's clock
  const margin = days >= MAX_DAYS ? 5 * 60_000 : 0;
  return new Date(now - days * 86_400_000 + margin).toISOString();
}

function parseKind(raw: string | null) {
  return kinds.find((k) => k.value === raw) ?? kinds[0]!;
}

function parseDays(raw: string | null): number {
  return periods.find((p) => String(p.days) === raw)?.days ?? DEFAULT_DAYS;
}

export function ChangesPage() {
  const [params, setParams] = useSearchParams();
  const kind = parseKind(params.get('kind'));
  const store = params.get('store') ?? '';
  const days = parseDays(params.get('days'));
  const page = parsePage(params.get('page'));

  function update(changes: Record<string, string | null>) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    });
  }

  const stores = api.useQuery('get', '/api/stores', {}, { staleTime: 10 * 60_000 });
  const filters = {
    kind: kind.value === 'all' ? undefined : kind.value,
    store: store || undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  // Keyed by the period, not by `since`: the key stays put while `since` is computed per request.
  const changes = useQuery({
    queryKey: ['get', '/api/changes', { ...filters, days }],
    queryFn: async ({ signal }) => {
      const { data } = await fetchClient.GET('/api/changes', {
        params: { query: { ...filters, since: sinceFor(days) } },
        signal,
      });
      return data!; // non-OK responses throw in the client middleware
    },
    placeholderData: keepPreviousData,
  });

  const period = periods.find((p) => p.days === days)!;
  const storeName = stores.data?.find((s) => s.code === store)?.name ?? store;
  const scope = `in the last ${period.label}${store ? ` at ${storeName}` : ''}`;
  const wider = periods.find((p) => p.days > days);

  return (
    <section>
      <h1>Recent changes</h1>

      <form className={styles.filters} onSubmit={(e) => e.preventDefault()}>
        <fieldset className={styles.kinds}>
          <legend className="visually-hidden">Show</legend>
          {kinds.map((k) => (
            <label key={k.value} className={styles.kind}>
              <input
                type="radio"
                name="kind"
                value={k.value}
                checked={k === kind}
                onChange={() =>
                  update({ kind: k.value === 'priceChange' ? null : k.value, page: null })
                }
              />
              <span>{k.label}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.selects}>
          <select
            aria-label="Store"
            value={store}
            onChange={(e) => update({ store: e.target.value || null, page: null })}
          >
            <option value="">All stores</option>
            {store && !stores.data?.some((s) => s.code === store) && (
              <option value={store}>{store}</option>
            )}
            {stores.data?.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Period"
            value={days}
            onChange={(e) =>
              update({
                days: Number(e.target.value) === DEFAULT_DAYS ? null : e.target.value,
                page: null,
              })
            }
          >
            {periods.map((p) => (
              <option key={p.days} value={p.days}>
                Last {p.label}
              </option>
            ))}
          </select>
        </div>
      </form>

      {changes.isPending ? (
        <Loading />
      ) : !changes.data ? (
        <ErrorMessage error={changes.error} onRetry={() => changes.refetch()} />
      ) : changes.data.items.length === 0 && changes.data.total > 0 ? (
        <Empty>
          This page is past the end of the list.{' '}
          <button type="button" className="button" onClick={() => update({ page: null })}>
            Back to page 1
          </button>
        </Empty>
      ) : changes.data.items.length === 0 ? (
        <Empty>
          No {kind.noun[1]} {scope}.
          {wider && (
            <button
              type="button"
              className="button"
              onClick={() => update({ days: String(wider.days), page: null })}
            >
              Show the last {wider.label}
            </button>
          )}
        </Empty>
      ) : (
        <>
          {changes.isError && (
            <InlineError error={changes.error} onRetry={() => changes.refetch()} />
          )}
          <p className={styles.count} aria-live="polite">
            {changes.isPlaceholderData
              ? // The rows below are still the previous filter's; don't describe them as the new one.
                'Loading…'
              : `${changes.data.total} ${kind.noun[changes.data.total === 1 ? 0 : 1]} ${scope}`}
          </p>
          <div
            aria-busy={changes.isFetching}
            className={changes.isPlaceholderData ? styles.stale : undefined}
          >
            {byDay(changes.data.items).map(([day, items]) => (
              <section key={day} className={styles.day} aria-label={dayLabel(day)}>
                <h2 className={styles.dayHeading}>{dayLabel(day)}</h2>
                <ul className={styles.list}>
                  {items.map((c) => (
                    <ChangeRow key={`${c.listingId}-${c.kind}-${c.at}`} change={c} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <Pager
            page={changes.data.page}
            pageSize={changes.data.pageSize}
            total={changes.data.total}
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

function ChangeRow({ change: c }: { change: Change }) {
  const name = c.productName ?? c.listingName;
  return (
    <li className={styles.row}>
      <div className={styles.what}>
        {c.productId != null ? (
          <Link to={`/product/${c.productId}`} className={styles.name}>
            {name}
          </Link>
        ) : (
          // Not matched to a product yet: nothing to link to.
          <span className={styles.name}>{name}</span>
        )}
        <span className={styles.meta}>
          {c.store.name} · {formatTime(Date.parse(c.at))}
        </span>
      </div>
      <div className={styles.right}>
        <ChangeValue change={c} />
        {/* The same name can come in several sizes, and names often leave the size out. */}
        {c.volumeMl != null && <span className={styles.size}>{formatVolume(c.volumeMl)}</span>}
      </div>
    </li>
  );
}

/**
 * What changed, stated as shelf prices only: the previous and the current price side by side,
 * never a reduction amount, percentage or strikethrough (alcohol discounts can't be advertised).
 */
function ChangeValue({ change: c }: { change: Change }) {
  const price = c.price != null ? formatPrice(c.price) : null;
  switch (c.kind) {
    case 'priceChange': {
      if (c.previousPrice == null || c.price == null) {
        return <span className={styles.value}>{price && <strong>{price}</strong>}</span>;
      }
      const up = c.price > c.previousPrice;
      const previous = formatPrice(c.previousPrice);
      return (
        <span
          className={styles.value}
          role="img"
          aria-label={`Price went ${up ? 'up' : 'down'} from ${previous} to ${price}`}
        >
          <span className={styles.previous}>{previous}</span>
          <Step up={up} />
          <strong>{price}</strong>
        </span>
      );
    }
    case 'stockChange':
      return (
        <span className={styles.value}>
          <span className={c.inStock ? undefined : styles.out}>
            {c.inStock ? 'Back in stock' : 'Out of stock'}
          </span>
          {price && <strong>{price}</strong>}
        </span>
      );
    case 'new':
      return (
        <span className={styles.value}>
          <span className={styles.label}>New listing</span>
          {price && <strong>{price}</strong>}
        </span>
      );
    case 'gone':
      // The API sends the last shelf price as previousPrice; price is null.
      return (
        <span className={styles.value}>
          <span className={styles.label}>No longer listed</span>
          {c.previousPrice != null && (
            <span className={styles.previous}>{formatPrice(c.previousPrice)}</span>
          )}
        </span>
      );
  }
}

/** A small step, the same shape as the price-history chart's lines. */
function Step({ up }: { up: boolean }) {
  return (
    <svg className={styles.step} width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
      <path d={up ? 'M1 10h7V2h9' : 'M1 2h7v8h9'} />
    </svg>
  );
}

/** Groups changes (already newest first) by local calendar day: [YYYY-MM-DD, changes][]. */
function byDay(items: Change[]): [string, Change[]][] {
  const groups = new Map<string, Change[]>();
  for (const c of items) {
    const key = localDay(new Date(c.at));
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups];
}

function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dayLabel(day: string): string {
  const today = new Date();
  if (day === localDay(today)) return 'Today';
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (day === localDay(yesterday)) return 'Yesterday';
  return formatDate(`${day}T12:00:00`);
}
