import { describe, expect, it } from 'vitest';
import { retryOnce } from './queryClient';

describe('retryOnce', () => {
  it('never retries client errors', () => {
    expect(retryOnce(0, { status: 400, title: 'Bad query' })).toBe(false);
    expect(retryOnce(0, { status: 404, title: 'Not Found' })).toBe(false);
  });

  it('retries server and network errors once', () => {
    expect(retryOnce(0, { status: 502, title: null, detail: null })).toBe(true);
    expect(retryOnce(1, { status: 502, title: null, detail: null })).toBe(false);
    expect(retryOnce(0, new TypeError('Failed to fetch'))).toBe(true);
    expect(retryOnce(1, new TypeError('Failed to fetch'))).toBe(false);
  });
});
