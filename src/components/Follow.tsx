import { errorMessage } from '../api/errors';
import { useMe } from '../auth';
import { itemsFor, useFollow, useUnfollow, useWatchlist } from '../watchlist';
import { SignInLink } from './Account';
import { TargetPrice } from './TargetPrice';
import styles from './Follow.module.css';

/**
 * Product page: follow the bottle (signed in) or sign in to follow it. A bottle already followed
 * through one store's listing shows that follow, not "Follow": a product follow on top would
 * alert twice.
 */
export function Follow({ productId, listingIds }: { productId: number; listingIds: number[] }) {
  const me = useMe();
  const watchlist = useWatchlist();
  const follow = useFollow();
  const unfollow = useUnfollow();

  // Unknown yet, or /api/me failed: the header already says so; don't guess here.
  if (me.data === undefined) return null;
  if (me.data === null) {
    return (
      <div className={styles.follow}>
        <SignInLink className="button" label="Sign in to follow" />
      </div>
    );
  }
  if (!watchlist.data) {
    return (
      <div className={styles.follow}>
        {watchlist.isError ? (
          <p className={styles.error} role="alert">
            Couldn’t load your watchlist: {errorMessage(watchlist.error)}{' '}
            <button type="button" className="link-button" onClick={() => watchlist.refetch()}>
              Try again
            </button>
          </p>
        ) : (
          <button type="button" className="button" disabled>
            Follow
          </button>
        )}
      </div>
    );
  }

  const items = itemsFor(watchlist.data, productId, listingIds);
  const busy = follow.isPending || unfollow.isPending;
  const reset = () => {
    follow.reset();
    unfollow.reset();
  };

  return (
    <div className={styles.follow}>
      {items.length === 0 ? (
        <button
          type="button"
          className="button"
          aria-pressed={false}
          disabled={busy}
          onClick={() => {
            reset();
            follow.mutate({ productId });
          }}
        >
          Follow
        </button>
      ) : (
        items.map((item) => (
          <div key={item.id} className={styles.item}>
            <button
              type="button"
              className={`button ${styles.following}`}
              aria-pressed={true}
              disabled={busy}
              onClick={() => {
                reset();
                unfollow.mutate(item.id);
              }}
            >
              {item.listing ? `✓ Following at ${item.listing.store.name}` : '✓ Following'}
            </button>
            <TargetPrice item={item} />
          </div>
        ))
      )}
      {follow.isError && (
        <p className={styles.error} role="alert">
          Couldn’t follow: {errorMessage(follow.error)}
        </p>
      )}
      {unfollow.isError && (
        <p className={styles.error} role="alert">
          Couldn’t unfollow: {errorMessage(unfollow.error)}
        </p>
      )}
    </div>
  );
}
