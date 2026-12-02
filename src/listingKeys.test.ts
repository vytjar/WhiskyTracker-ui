import { describe, expect, it } from 'vitest';
import { listingKeys } from './listingKeys';

const l = (id: number, code: string, isActive = true) => ({
  id,
  store: { code, name: code[0]!.toUpperCase() + code.slice(1) },
  isActive,
});

describe('listingKeys', () => {
  it('gives each listing its own colour in store-code order', () => {
    const keys = listingKeys([l(3, 'rimi'), l(1, 'barbora')]);
    expect(keys.get(1)).toEqual({ color: 'var(--series-1)', label: 'Barbora' });
    expect(keys.get(3)).toEqual({ color: 'var(--series-2)', label: 'Rimi' });
  });

  it('tells apart two listings at the same store', () => {
    const keys = listingKeys([l(5, 'rimi', false), l(9, 'rimi'), l(2, 'rimi')]);
    expect(keys.get(2)).toEqual({ color: 'var(--series-1)', label: 'Rimi' });
    expect(keys.get(9)).toEqual({ color: 'var(--series-2)', label: 'Rimi (2)' });
    expect(keys.get(5)).toEqual({ color: 'var(--series-3)', label: 'Rimi (no longer listed)' });
  });
});
