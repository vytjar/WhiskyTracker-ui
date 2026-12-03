import { describe, expect, it } from 'vitest';
import {
  atOrBelowTarget,
  currentPrice,
  parseTarget,
  targetText,
  type WatchlistItem,
} from './watchlist';

describe('parseTarget', () => {
  it.each([
    ['79,99', 79.99],
    ['79.99', 79.99],
    [' 79,99 € ', 79.99],
    ['80', 80],
    ['80,5', 80.5],
  ])('reads %j as %d', (text, value) => {
    expect(parseTarget(text)).toEqual({ ok: true, value });
  });

  it('reads empty as no target', () => {
    expect(parseTarget('  ')).toEqual({ ok: true, value: null });
  });

  it.each(['abc', '79,999', '-5', '1.000,00', '79,'])('rejects %j', (text) => {
    expect(parseTarget(text).ok).toBe(false);
  });

  it('rejects zero', () => {
    expect(parseTarget('0,00')).toEqual({ ok: false, message: 'The price must be more than 0.' });
  });

  it('formats a target for the input with a decimal comma', () => {
    expect(targetText(79.9)).toBe('79,90');
    expect(targetText(null)).toBe('');
  });
});

const item = (over: Partial<WatchlistItem>): WatchlistItem => ({
  id: 1,
  productId: 680,
  listingId: null,
  targetPrice: null,
  createdAt: '2026-12-01T10:00:00Z',
  product: {
    id: 680,
    name: 'Lagavulin 16 YO',
    brand: 'Lagavulin',
    ageYears: 16,
    volumeMl: 700,
    abv: 43,
    imageUrl: null,
    lowestPrice: 86.29,
    lowestPriceStore: { code: 'drinkas', name: 'Drinkas' },
    storeCount: 3,
    inStock: true,
  },
  listing: null,
  ...over,
});

describe('target comparison', () => {
  it('uses the product’s lowest shelf price for a followed product', () => {
    expect(currentPrice(item({}))).toBe(86.29);
    expect(atOrBelowTarget(item({ targetPrice: 86.29 }))).toBe(true);
    expect(atOrBelowTarget(item({ targetPrice: 86 }))).toBe(false);
    expect(atOrBelowTarget(item({ targetPrice: null }))).toBe(false);
  });

  it('uses the listing’s shelf price for a followed listing', () => {
    const listing = {
      id: 3,
      store: { code: 'rimi', name: 'Rimi' },
      url: 'https://rimi.lt/p/3',
      rawName: 'Lagavulin 16',
      price: 89.99,
      inStock: true,
      isActive: true,
    };
    const followed = item({ productId: null, listingId: 3, listing, targetPrice: 88 });
    expect(currentPrice(followed)).toBe(89.99);
    expect(atOrBelowTarget(followed)).toBe(false);
  });

  it('needs the bottle in stock, like the targetReached alert', () => {
    const product = item({ targetPrice: 90 }).product!;
    expect(
      atOrBelowTarget(item({ targetPrice: 90, product: { ...product, inStock: false } })),
    ).toBe(false);
  });

  it('needs a followed listing in stock and still listed', () => {
    const listing = {
      id: 3,
      store: { code: 'rimi', name: 'Rimi' },
      url: 'https://rimi.lt/p/3',
      rawName: 'Lagavulin 16',
      price: 80,
      inStock: true,
      isActive: true,
    };
    const followed = (over: Partial<typeof listing>) =>
      item({ productId: null, listingId: 3, targetPrice: 85, listing: { ...listing, ...over } });
    expect(atOrBelowTarget(followed({}))).toBe(true);
    expect(atOrBelowTarget(followed({ inStock: false }))).toBe(false);
    expect(atOrBelowTarget(followed({ isActive: false }))).toBe(false);
  });

  it('never matches without a price', () => {
    const noPrice = item({ targetPrice: 50 });
    noPrice.product!.lowestPrice = null;
    expect(atOrBelowTarget(noPrice)).toBe(false);
  });
});
