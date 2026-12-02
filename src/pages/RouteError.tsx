import { Link, isRouteErrorResponse, useRouteError } from 'react-router';

/** A lazy route's code failed to load: offline before it was cached, or an old tab after a deploy. */
function isChunkLoadError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      error.message,
    )
  );
}

/** Shown inside the app shell when a route fails to load or render. Reloading fixes both causes. */
export function RouteError() {
  const error = useRouteError();
  const chunk = isChunkLoadError(error);
  if (!chunk && !isRouteErrorResponse(error)) console.error(error);

  return (
    <section role="alert">
      <h1>{chunk ? 'This page couldn’t load' : 'Something went wrong'}</h1>
      <p>
        {chunk
          ? navigator.onLine
            ? 'The app may have been updated. Reloading gets the latest version.'
            : 'You’re offline and this page isn’t saved on the device yet.'
          : 'Reloading usually fixes it.'}
      </p>
      <p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Reload
        </button>{' '}
        <Link to="/">Go to search</Link>
      </p>
    </section>
  );
}
