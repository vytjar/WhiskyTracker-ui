import type { ReactNode } from 'react';
import { errorMessage } from '../api/errors';
import styles from './QueryStatus.module.css';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p className={styles.status} role="status">
      {label}
    </p>
  );
}

export function ErrorMessage({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className={`${styles.status} ${styles.error}`} role="alert">
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/** A failed refresh while older data is still on screen: say so without hiding the data. */
export function InlineError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <p className={styles.inline} role="alert">
      Couldn't refresh: {errorMessage(error)}{' '}
      <button type="button" className="link-button" onClick={onRetry}>
        Try again
      </button>
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className={`${styles.status} ${styles.empty}`}>{children}</div>;
}
