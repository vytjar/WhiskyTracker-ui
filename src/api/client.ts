import createFetchClient, { type Middleware } from 'openapi-fetch';
import createQueryClient from 'openapi-react-query';
import type { components, paths } from './schema';

export type Schemas = components['schemas'];

/**
 * Every non-OK response becomes a problem-shaped error carrying the HTTP status. The API answers
 * with problem+json, but `status` is optional there; anything else (an empty 502 from the reverse
 * proxy, an HTML error page) would otherwise reach the hooks as `data: null` or a parse error.
 */
const problemErrors: Middleware = {
  async onResponse({ response }) {
    if (response.ok) return;
    const fallback = { title: response.statusText || null, detail: null };
    let body: unknown = null;
    if ((response.headers.get('Content-Type') ?? '').includes('json')) {
      body = await response
        .clone()
        .json()
        .catch(() => null);
    }
    const problem = typeof body === 'object' && body !== null ? body : fallback;
    throw { ...problem, status: response.status };
  },
};

/**
 * Every request that changes data says it's JSON, body or not. The API requires it on writes
 * (415 otherwise) as its CSRF guard: a cross-site form can't send this header.
 */
const jsonWrites: Middleware = {
  onRequest({ request }) {
    if (
      request.method !== 'GET' &&
      request.method !== 'HEAD' &&
      !request.headers.has('Content-Type')
    ) {
      request.headers.set('Content-Type', 'application/json');
    }
    return request;
  },
};

/** Typed fetch client. Same origin: the API's session cookie goes along automatically. */
export const fetchClient = createFetchClient<paths>({
  baseUrl: globalThis.location?.origin ?? '',
  credentials: 'same-origin',
});
fetchClient.use(jsonWrites, problemErrors);

/** TanStack Query hooks generated from the contract: `api.useQuery('get', '/api/...', init)`. */
export const api = createQueryClient(fetchClient);
