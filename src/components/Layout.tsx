import { NavLink, Outlet } from 'react-router';
import { useMe } from '../auth';
import { useUnreadCount } from '../notifications';
import { AccountMenu, SignInError } from './Account';
import { Icon, type IconName } from './Icon';
import styles from './Layout.module.css';

const tabs: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Search', icon: 'search', end: true },
  { to: '/changes', label: 'Changes', icon: 'changes' },
  { to: '/watchlist', label: 'Watchlist', icon: 'star' },
  { to: '/notifications', label: 'Alerts', icon: 'bell' },
];

export function Layout() {
  const me = useMe();
  const count = useUnreadCount().data;
  // A disabled query keeps its last data: once the session ends, the count isn't theirs to show.
  const unread = me.data ? (count ?? 0) : 0;
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <NavLink to="/" className={styles.brand}>
          <img src="/favicon.svg" alt="" width={28} height={28} />
          WhiskyTracker
        </NavLink>
      </header>

      <div className={styles.account}>
        <AccountMenu />
      </div>

      <nav className={styles.nav} aria-label="Main">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) => (isActive ? `${styles.tab} ${styles.active}` : styles.tab)}
            // The badge is decoration; say the count in the tab's name.
            aria-label={
              tab.to === '/notifications' && unread > 0
                ? `${tab.label}, ${unread} unread`
                : undefined
            }
          >
            <span className={styles.icon}>
              <Icon name={tab.icon} />
              {tab.to === '/notifications' && unread > 0 && (
                <span className={styles.badge} aria-hidden="true">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </span>
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </nav>

      <main className={styles.main}>
        <SignInError />
        <Outlet />
      </main>
    </div>
  );
}
