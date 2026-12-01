import createFetchClient from 'openapi-fetch';
import createQueryClient from 'openapi-react-query';
import type { components, paths } from './schema';

/** Typed fetch client. Same origin: the API's session cookie goes along automatically. */
export const fetchClient = createFetchClient<paths>({
  baseUrl: globalThis.location?.origin ?? '',
  credentials: 'same-origin',
});

/** TanStack Query hooks generated from the contract: `api.useQuery('get', '/api/...', init)`. */
export const api = createQueryClient(fetchClient);

export type Schemas = components['schemas'];
