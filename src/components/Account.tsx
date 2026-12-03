import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { signInHref, useMe, useSignOut } from '../auth';
import { ErrorMessage, Loading } from './QueryStatus';
import styles from './Account.module.css';

/** The current page as a path to come back to after sign-in, without a stale sign-in error. */
function useReturnPath(): string {
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  params.delete('signInError');
  const rest = params.toString();
  return rest ? `${pathname}?${rest}` : pathname;
}

/** The server has no Google sign-in set up (the API said so with `signInError=unavailable`). */
function useSignInUnavailable(): boolean {
  const [params] = useSearchParams();
  return params.get('signInError') === 'unavailable';
}

export function SignInLink({
  className,
  label = 'Sign in with Google',
}: {
  className?: string;
  label?: string;
}) {
  const returnPath = useReturnPath();
  // While the banner says sign-in is unavailable, don't offer a try that ends the same way.
  if (useSignInUnavailable()) return null;
  // A plain link on purpose: sign-in leaves the app for Google and comes back.
  return (
    <a className={className} href={signInHref(returnPath)}>
      {label}
    </a>
  );
}

/** Header control: "Sign in", or the signed-in user's menu with "Sign out". */
export function AccountMenu() {
  const me = useMe();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  // Unknown yet (or /api/me failed): show nothing rather than a "Sign in" that may be wrong.
  if (me.data === undefined) return <div className={styles.account} />;
  if (me.data === null) {
    return (
      <div className={styles.account}>
        {/* Short for the header bar; the bigger buttons say "with Google". */}
        <SignInLink className={styles.signIn} label="Sign in" />
      </div>
    );
  }

  const { displayName, email, avatarUrl } = me.data;
  return (
    <div className={styles.account} ref={ref}>
      <button
        type="button"
        className={styles.avatarButton}
        aria-label={`Account: ${displayName}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
      >
        <Avatar name={displayName} url={avatarUrl} />
      </button>
      {open && (
        <div id={menuId} className={styles.menu}>
          <p className={styles.who}>
            <strong>{displayName}</strong>
            {email && <span>{email}</span>}
          </p>
          <button
            type="button"
            className="button"
            disabled={signOut.isPending}
            onClick={() => signOut.mutate(undefined, { onSuccess: () => setOpen(false) })}
          >
            {signOut.isPending ? 'Signing out…' : 'Sign out'}
          </button>
          {signOut.isError && <p role="alert">Couldn’t sign out. Try again.</p>}
        </div>
      )}
    </div>
  );
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return (
      <img
        className={styles.avatar}
        src={url}
        alt=""
        width={32}
        height={32}
        // Google profile pictures can refuse requests that carry a referrer.
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span className={styles.avatar} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

/**
 * Shown after sign-in didn't work. Google sign-in failed or was cancelled: the API redirects to
 * `/?signInError=1`, and another try may work. The server has no Google sign-in set up: the API
 * goes back to the returnUrl page with `signInError=unavailable`, and another try would end the
 * same way, so neither this banner nor any other "Sign in" link offers one.
 */
export function SignInError() {
  const [params, setParams] = useSearchParams();
  const error = params.get('signInError');
  if (error !== '1' && error !== 'unavailable') return null;
  const dismiss = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('signInError');
        return next;
      },
      { replace: true },
    );
  return (
    <div className={styles.banner} role="alert">
      {error === 'unavailable' ? (
        <p>Sign-in isn’t available right now. Search, prices and recent changes work without it.</p>
      ) : (
        <p>Sign-in didn’t complete, so you’re still signed out.</p>
      )}
      <div className={styles.bannerActions}>
        {error === '1' && <SignInLink className="button" />}
        <button type="button" className="link-button" onClick={dismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
}

/** Body of a signed-in page: the page itself, or an invitation to sign in. */
export function RequireSignIn({
  title,
  why,
  children,
}: {
  title: string;
  why: string;
  children: ReactNode;
}) {
  const me = useMe();
  if (me.isPending) return <Loading />;
  // A failure other than "signed out" (401 is null, not an error): don't claim they're signed out.
  if (me.data === undefined) return <ErrorMessage error={me.error} onRetry={() => me.refetch()} />;
  if (me.data === null) {
    return (
      <section>
        <h1>{title}</h1>
        <div className={styles.prompt}>
          <p>{why}</p>
          <SignInLink className="button" />
        </div>
      </section>
    );
  }
  return children;
}
