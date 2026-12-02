import { RequireSignIn } from '../components/Account';
import { Placeholder } from '../components/Placeholder';

export function WatchlistPage() {
  return (
    <RequireSignIn
      title="Watchlist"
      why="Sign in with Google to follow bottles and set the shelf price you’d buy at."
    >
      <Placeholder title="Watchlist">Bottles you follow.</Placeholder>
    </RequireSignIn>
  );
}
