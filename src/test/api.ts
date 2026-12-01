import { vi } from 'vitest';

/** `body: undefined` sends an empty body (e.g. a bare 502 from the reverse proxy). */
type Handler = (url: URL) => { status?: number; body?: unknown };

const handlers = new Map<string, Handler>();
export const requests: URL[] = [];

/** Answer requests to `path` (exact pathname) with JSON. Reset after each test. */
export function mockApi(path: string, handler: Handler): void;
export function mockApi(path: string, body: unknown): void;
export function mockApi(path: string, handlerOrBody: unknown) {
  handlers.set(
    path,
    typeof handlerOrBody === 'function'
      ? (handlerOrBody as Handler)
      : () => ({ body: handlerOrBody }),
  );
}

export function resetApiMocks() {
  handlers.clear();
  requests.length = 0;
}

// Installed before any module creates the API client (setup files run first).
vi.stubGlobal(
  'fetch',
  vi.fn(async (input: Request | string) => {
    const url = new URL(typeof input === 'string' ? input : input.url, 'http://localhost');
    requests.push(url);
    const handler = handlers.get(url.pathname);
    if (!handler) {
      return new Response(JSON.stringify({ status: 404, title: 'Not Found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/problem+json' },
      });
    }
    const { status = 200, body } = handler(url);
    if (body === undefined) return new Response(null, { status });
    return new Response(JSON.stringify(body), {
      status,
      headers: {
        'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json',
      },
    });
  }),
);
