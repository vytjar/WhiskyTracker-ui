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

/** Typed fetch client. Same origin: the API's session cookie goes along automatically. */
export const fetchClient = createFetchClient<paths>({
  baseUrl: globalThis.location?.origin ?? '',
  credentials: 'same-origin',
});
fetchClient.use(problemErrors);

/** TanStack Query hooks generated from the contract: `api.useQuery('get', '/api/...', init)`. */
export const api = createQueryClient(fetchClient);
