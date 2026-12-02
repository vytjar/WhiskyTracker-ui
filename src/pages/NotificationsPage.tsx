import { RequireSignIn } from '../components/Account';
import { Placeholder } from '../components/Placeholder';

export function NotificationsPage() {
  return (
    <RequireSignIn
      title="Alerts"
      why="Sign in with Google to get alerts when the shelf price or stock of a bottle you follow changes."
    >
      <Placeholder title="Alerts">Price changes on the bottles you follow.</Placeholder>
    </RequireSignIn>
  );
}
