import createFetchClient, { type Middleware } from 'openapi-fetch';
import createQueryClient from 'openapi-react-query';
import type { components, paths } from './schema';

export type Schemas = components['schemas'];

/**
 * The API answers errors with problem+json. Anything else that isn't OK (an empty 502 from the
 * reverse proxy, an HTML error page) would otherwise reach the hooks as `data: null` or a JSON
 * parse error, so it's turned into a problem-shaped error here.
 */
const nonJsonErrors: Middleware = {
  async onResponse({ response }) {
    if (response.ok) return;
    const type = response.headers.get('Content-Type') ?? '';
    const body = await response.clone().text();
    if (body && type.includes('json')) return;
    throw { status: response.status, title: response.statusText || null, detail: null };
  },
};

/** Typed fetch client. Same origin: the API's session cookie goes along automatically. */
export const fetchClient = createFetchClient<paths>({
  baseUrl: globalThis.location?.origin ?? '',
  credentials: 'same-origin',
});
fetchClient.use(nonJsonErrors);

/** TanStack Query hooks generated from the contract: `api.useQuery('get', '/api/...', init)`. */
export const api = createQueryClient(fetchClient);
