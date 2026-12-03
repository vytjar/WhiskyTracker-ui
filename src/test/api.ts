import { vi } from 'vitest';

/**
 * `body: undefined` sends an empty body (e.g. a bare 502 from the reverse proxy). The handler gets
 * the request too, for its method and body; it may be async to read the body.
 */
type Result = { status?: number; body?: unknown };
type Handler = (url: URL, request: Request) => Result | Promise<Result>;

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
  // So a test that reads fetch's calls sees only its own requests.
  vi.mocked(fetch).mockClear();
}

// Installed before any module creates the API client (setup files run first).
vi.stubGlobal(
  'fetch',
  vi.fn(async (input: Request | string) => {
    const request =
      typeof input === 'string' ? new Request(new URL(input, 'http://localhost')) : input;
    const url = new URL(request.url, 'http://localhost');
    requests.push(url);
    const handler = handlers.get(url.pathname);
    if (!handler) {
      return new Response(JSON.stringify({ status: 404, title: 'Not Found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/problem+json' },
      });
    }
    const { status = 200, body } = await handler(url, request.clone());
    if (body === undefined) return new Response(null, { status });
    return new Response(JSON.stringify(body), {
      status,
      headers: {
        'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json',
      },
    });
  }),
);
