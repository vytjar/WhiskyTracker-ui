import { describe, expect, it } from 'vitest';
import { errorMessage, isNotFound } from './errors';
import { fetchClient } from './client';
import { mockApi } from '../test/api';

describe('API errors', () => {
  it('carries the HTTP status even when the problem body has none', async () => {
    mockApi('/api/stores', () => ({ status: 404, body: { title: 'Not Found' } }));
    const error = await fetchClient.GET('/api/stores').catch((e: unknown) => e);
    expect(isNotFound(error)).toBe(true);
    expect(errorMessage(error)).toBe('Not Found');
  });

  it('treats a body with only a title as a problem', () => {
    expect(errorMessage({ title: 'Nope' })).toBe('Nope');
  });
});
