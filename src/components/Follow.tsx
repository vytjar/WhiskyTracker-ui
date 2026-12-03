import { errorMessage } from '../api/errors';
import { useMe } from '../auth';
import { productItem, useFollow, useUnfollow, useWatchlist } from '../watchlist';
import { SignInLink } from './Account';
import { TargetPrice } from './TargetPrice';
import styles from './Follow.module.css';

/** Product page: follow the bottle (signed in) or sign in to follow it. */
export function Follow({ productId }: { productId: number }) {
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

  const item = productItem(watchlist.data, productId);
  const busy = follow.isPending || unfollow.isPending;
  const failed = follow.isError ? follow.error : unfollow.isError ? unfollow.error : null;

  return (
    <div className={styles.follow}>
      <button
        type="button"
        className={`button ${item ? styles.following : ''}`}
        aria-pressed={!!item}
        disabled={busy}
        onClick={() => {
          follow.reset();
          unfollow.reset();
          if (item) unfollow.mutate(item.id);
          else follow.mutate({ productId });
        }}
      >
        {item ? '✓ Following' : 'Follow'}
      </button>
      {item && <TargetPrice item={item} />}
      {failed != null && (
        <p className={styles.error} role="alert">
          {item ? 'Couldn’t unfollow' : 'Couldn’t follow'}: {errorMessage(failed)}
        </p>
      )}
    </div>
  );
}
