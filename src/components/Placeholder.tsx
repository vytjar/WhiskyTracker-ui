import type { ReactNode } from 'react';
import styles from './Placeholder.module.css';

/** Stand-in body for pages whose API endpoints don't exist yet. */
export function Placeholder({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h1>{title}</h1>
      <div className={styles.box}>
        <p>{children}</p>
        <p className={styles.note}>Waiting for the API.</p>
      </div>
    </section>
  );
}
