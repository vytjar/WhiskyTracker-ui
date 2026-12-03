import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { errorMessage } from '../api/errors';
import { RequireSignIn } from '../components/Account';
import { Pager } from '../components/Pager';
import { PriceStep } from '../components/PriceStep';
import { Empty, ErrorMessage, InlineError, Loading } from '../components/QueryStatus';
import { dayLabel, localDay } from '../days';
import { formatPrice, formatTime, formatVolume } from '../format';
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
  type Notification,
} from '../notifications';
import { parsePage } from '../paging';
import styles from './NotificationsPage.module.css';

export function NotificationsPage() {
  return (
    <RequireSignIn
      title="Alerts"
      why="Sign in with Google to get alerts when the shelf price or stock of a bottle you follow changes."
    >
      <Alerts />
    </RequireSignIn>
  );
}

function Alerts() {
  const [params, setParams] = useSearchParams();
  const unreadOnly = params.get('unread') === '1';
  const page = parsePage(params.get('page'));
  const list = useNotifications({ unreadOnly, page });
  const unread = useUnreadCount().data ?? 0;
  const markAll = useMarkAllRead();
  // Under Unread, read alerts leave the server's list, so later page offsets move up: after
  // marking any read here, "Next" starts again from page 1 rather than skip alerts.
  const [readHere, setReadHere] = useState<string | null>(null);
  const view = `${unreadOnly}:${page}`;
  const onRead = () => setReadHere(view);
  const anyUnread = unread > 0 || !!list.data?.items.some((n) => n.readAt == null);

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

  return (
    <section>
      <div className={styles.top}>
        <h1>Alerts</h1>
        {anyUnread && (
          <button
            type="button"
            className="button"
            disabled={markAll.isPending}
            onClick={() => markAll.mutate(undefined, { onSuccess: onRead })}
          >
            {markAll.isPending ? 'Marking…' : 'Mark all read'}
          </button>
        )}
      </div>
      {markAll.isError && (
        <p className={styles.error} role="alert">
          Couldn’t mark all read: {errorMessage(markAll.error)}
        </p>
      )}

      <fieldset className={styles.views}>
        <legend className="visually-hidden">Show</legend>
        {[
          { value: false, label: 'All' },
          { value: true, label: unread > 0 ? `Unread (${unread})` : 'Unread' },
        ].map((v) => (
          <label key={String(v.value)} className={styles.view}>
            <input
              type="radio"
              name="view"
              checked={v.value === unreadOnly}
              onChange={() => update({ unread: v.value ? '1' : null, page: null })}
            />
            <span>{v.label}</span>
          </label>
        ))}
      </fieldset>

      {list.isPending ? (
        <Loading />
      ) : !list.data ? (
        <ErrorMessage error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.items.length === 0 && list.data.total > 0 ? (
        <Empty>
          This page is past the end of the list.{' '}
          <button type="button" className="button" onClick={() => update({ page: null })}>
            Back to page 1
          </button>
        </Empty>
      ) : list.data.items.length === 0 ? (
        unreadOnly ? (
          <Empty>
            <p>No unread alerts.</p>
            <button type="button" className="button" onClick={() => update({ unread: null })}>
              Show all
            </button>
          </Empty>
        ) : (
          <Empty>
            <p>No alerts yet.</p>
            <p>
              You get one when the shelf price or stock of a bottle on your{' '}
              <Link to="/watchlist">watchlist</Link> changes.
            </p>
          </Empty>
        )
      ) : (
        <>
          {list.isError && <InlineError error={list.error} onRetry={() => list.refetch()} />}
          <ul
            className={`${styles.list} ${list.isPlaceholderData ? styles.stale : ''}`}
            aria-busy={list.isFetching}
          >
            {list.data.items.map((n) => (
              <AlertRow key={n.id} alert={n} onRead={onRead} />
            ))}
          </ul>
          <Pager
            page={list.data.page}
            pageSize={list.data.pageSize}
            total={list.data.total}
            onPage={(p) => {
              const restart = unreadOnly && readHere === view && p > page;
              if (restart) {
                setReadHere(null);
                // Already on page 1, the URL doesn't change: reload it here.
                if (page === 1) void list.refetch();
                else update({ page: null });
              } else {
                update({ page: p > 1 ? String(p) : null });
              }
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      )}
    </section>
  );
}

function AlertRow({ alert: n, onRead }: { alert: Notification; onRead: () => void }) {
  const markRead = useMarkRead();
  const unread = n.readAt == null;
  const name = n.productName ?? n.listingName;
  const read = () => {
    if (unread && !markRead.isPending) markRead.mutate(n.id, { onSuccess: onRead });
  };
  const when = `${dayLabel(localDay(new Date(n.at)))} ${formatTime(Date.parse(n.at))}`;

  return (
    <li className={unread ? `${styles.row} ${styles.unread}` : styles.row}>
      {unread && <span className="visually-hidden">Unread: </span>}
      <div className={styles.what}>
        {n.productId != null ? (
          // Opening the bottle reads the alert.
          <Link to={`/product/${n.productId}`} className={styles.name} onClick={read}>
            {name}
          </Link>
        ) : (
          <span className={styles.name}>{name}</span>
        )}
        <span className={styles.meta}>
          {[n.store.name, n.volumeMl != null ? formatVolume(n.volumeMl) : null, when]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      <div className={styles.value}>
        <AlertValue alert={n} />
      </div>
      <div className={styles.actions}>
        <a href={n.url} target="_blank" rel="noopener noreferrer" onClick={read}>
          Open at {n.store.name} ↗
        </a>
        {unread && (
          <button
            type="button"
            className="link-button"
            disabled={markRead.isPending}
            onClick={read}
            aria-label={`Mark read: ${name}`}
          >
            Mark read
          </button>
        )}
      </div>
      {markRead.isError && (
        <p className={styles.error} role="alert">
          Couldn’t mark read: {errorMessage(markRead.error)}
        </p>
      )}
    </li>
  );
}

/** What happened, as shelf prices and stock only (no discount wording; see PriceStep). */
function AlertValue({ alert: n }: { alert: Notification }) {
  switch (n.kind) {
    case 'targetReached':
      return (
        <>
          <span className={styles.hit}>
            {n.targetPrice != null
              ? `At or below your ${formatPrice(n.targetPrice)}`
              : 'At or below your price'}
          </span>
          <strong>{formatPrice(n.price)}</strong>
        </>
      );
    case 'priceDrop':
    case 'priceRise':
      return <PriceStep previous={n.previousPrice} price={n.price} className={styles.step} />;
    case 'backInStock':
      return (
        <>
          <span>Back in stock</span>
          <strong>{formatPrice(n.price)}</strong>
        </>
      );
    case 'outOfStock':
      return (
        <>
          <span className={styles.out}>Out of stock</span>
          <strong>{formatPrice(n.price)}</strong>
        </>
      );
  }
}
