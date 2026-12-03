import { Link } from 'react-router';
import { errorMessage } from '../api/errors';
import { RequireSignIn } from '../components/Account';
import { ProductImage } from '../components/ProductImage';
import { Empty, ErrorMessage, InlineError, Loading } from '../components/QueryStatus';
import { TargetPrice } from '../components/TargetPrice';
import { formatAttributes, formatPrice } from '../format';
import {
  atOrBelowTarget,
  currentPrice,
  useUnfollow,
  useWatchlist,
  type WatchlistItem,
} from '../watchlist';
import styles from './WatchlistPage.module.css';

export function WatchlistPage() {
  return (
    <RequireSignIn
      title="Watchlist"
      why="Sign in with Google to follow bottles and set the shelf price you’d buy at."
    >
      <Watchlist />
    </RequireSignIn>
  );
}

/** Newest first; the API doesn't promise an order. */
const byNewest = (a: WatchlistItem, b: WatchlistItem) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt);

function Watchlist() {
  const watchlist = useWatchlist();
  if (watchlist.isPending) return <Loading />;
  if (!watchlist.data) {
    return <ErrorMessage error={watchlist.error} onRetry={() => watchlist.refetch()} />;
  }
  const items = [...watchlist.data].sort(byNewest);

  return (
    <section>
      <h1>Watchlist</h1>
      {watchlist.isError && (
        <InlineError error={watchlist.error} onRetry={() => watchlist.refetch()} />
      )}
      {items.length === 0 ? (
        <Empty>
          <p>You’re not following any bottles yet.</p>
          <p>
            <Link to="/">Search</Link> for one and tap <strong>Follow</strong> on its page. You can
            set a shelf price to be alerted at.
          </p>
        </Empty>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <WatchRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}

function WatchRow({ item }: { item: WatchlistItem }) {
  const unfollow = useUnfollow();
  const { product, listing } = item;
  const name = product?.name ?? listing?.rawName ?? 'Unknown bottle';
  const price = currentPrice(item);
  const attributes = product ? formatAttributes(product) : '';

  return (
    <li className={styles.item}>
      <ProductImage src={product?.imageUrl ?? null} size={56} />
      <div className={styles.body}>
        <h2 className={styles.name}>
          {product ? <Link to={`/product/${product.id}`}>{name}</Link> : name}
        </h2>
        {attributes && <p className={styles.meta}>{attributes}</p>}
        <p className={styles.meta}>{where(item)}</p>
      </div>
      <div className={styles.price}>
        {price != null ? <strong>{formatPrice(price)}</strong> : <span>No price</span>}
        {atOrBelowTarget(item) && <span className={styles.hit}>At or below your price</span>}
      </div>
      <div className={styles.actions}>
        <TargetPrice item={item} />
        <button
          type="button"
          className="link-button"
          disabled={unfollow.isPending}
          onClick={() => unfollow.mutate(item.id)}
          aria-label={`Unfollow ${name}`}
        >
          {unfollow.isPending ? 'Unfollowing…' : 'Unfollow'}
        </button>
      </div>
      {unfollow.isError && (
        <p className={styles.error} role="alert">
          Couldn’t unfollow: {errorMessage(unfollow.error)}
        </p>
      )}
    </li>
  );
}

/** Where the price comes from: one store's listing, or the cheapest of the product's stores. */
function where({ product, listing }: WatchlistItem): string {
  if (listing) {
    if (!listing.isActive) return `${listing.store.name} only · no longer listed`;
    return `${listing.store.name} only${listing.inStock ? '' : ' · out of stock'}`;
  }
  if (!product) return '';
  if (product.storeCount === 0) return 'Not listed in any store now';
  const stores = product.storeCount === 1 ? '1 store' : `${product.storeCount} stores`;
  const at = product.lowestPriceStore ? `Lowest at ${product.lowestPriceStore.name} · ` : '';
  return `${at}${stores}${product.inStock ? '' : ' · out of stock'}`;
}
