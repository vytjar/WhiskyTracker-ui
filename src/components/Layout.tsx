import { NavLink, Outlet } from 'react-router';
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
          >
            <Icon name={tab.icon} />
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
